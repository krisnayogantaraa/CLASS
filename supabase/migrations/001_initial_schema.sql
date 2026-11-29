-- =============================================================================
-- C.L.A.S.S. - 001_initial_schema.sql
-- Run once in Supabase Dashboard > SQL Editor (new project, empty public schema).
--
-- Contents:
--   1. Enums
--   2. Tables: profiles, subjects, sessions, session_participants, credit_transactions
--   3. Indexes
--   4. Signup trigger (profile + 10 initial credits + ledger entry)
--   5. View: session_cards (security_invoker)
--   6. RPC: join_session (atomic, SECURITY DEFINER)
--   7. Row Level Security + grants
--
-- Out of scope (Final Day): reviews table, mentor_rankings view.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Enums
-- -----------------------------------------------------------------------------
create type public.session_type as enum ('mentor_class', 'study_session');
create type public.session_mode as enum ('online', 'offline');
create type public.session_status as enum ('scheduled', 'completed', 'cancelled');
create type public.participant_status as enum ('joined', 'cancelled', 'attended', 'no_show');
create type public.txn_type as enum ('initial_grant', 'join_spend', 'refund', 'mentor_earning');

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------

-- Master data, read-only for app users.
create table public.subjects (
  id      integer generated always as identity primary key,
  code    text not null unique,
  name    text not null,
  major   text not null,
  faculty text not null
);

-- One row per auth user. Created by the signup trigger (section 4).
create table public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  full_name            text not null default '',
  major                text,
  faculty              text,
  year                 integer check (year between 2000 and 2100),
  bio                  text,
  avatar_url           text,
  interest_subject_ids integer[] not null default '{}',
  interest_tags        text[] not null default '{}',
  preferred_mode       text not null default 'any'
                         check (preferred_mode in ('online', 'offline', 'any')),
  preferred_slots      text[] not null default '{}'
                         check (preferred_slots <@ array['morning', 'afternoon', 'evening', 'night']),
  credit_balance       integer not null default 10 check (credit_balance >= 0),
  onboarded            boolean not null default false,
  created_at           timestamptz not null default now()
);

create table public.sessions (
  id          uuid primary key default gen_random_uuid(),
  type        public.session_type not null,
  host_id     uuid not null references public.profiles (id) on delete cascade,
  subject_id  integer not null references public.subjects (id),
  title       text not null check (char_length(title) between 3 and 120),
  description text,
  tags        text[] not null default '{}',
  mode        public.session_mode not null,
  location    text,
  meeting_url text,
  start_at    timestamptz not null,
  end_at      timestamptz not null,
  capacity    integer not null check (capacity between 2 and 50),
  credit_cost integer not null default 0 check (credit_cost between 0 and 5),
  status      public.session_status not null default 'scheduled',
  created_at  timestamptz not null default now(),
  constraint sessions_end_after_start check (end_at > start_at),
  constraint sessions_study_session_is_free check (type <> 'study_session' or credit_cost = 0)
);

-- Written only through RPCs (join_session). ON DELETE RESTRICT on session_id means a
-- session that already has participants cannot be deleted (no silent credit loss).
create table public.session_participants (
  session_id uuid not null references public.sessions (id) on delete restrict,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  status     public.participant_status not null default 'joined',
  joined_at  timestamptz not null default now(),
  primary key (session_id, user_id)
);

-- Append-only credit ledger.
create table public.credit_transactions (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  session_id uuid references public.sessions (id) on delete set null,
  amount     integer not null check (amount <> 0),
  type       public.txn_type not null,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. Indexes
-- -----------------------------------------------------------------------------
create index sessions_start_at_idx          on public.sessions (start_at);
create index sessions_host_id_idx           on public.sessions (host_id);
create index sessions_subject_id_idx        on public.sessions (subject_id);
create index session_participants_user_idx  on public.session_participants (user_id);
create index credit_transactions_user_idx   on public.credit_transactions (user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 4. Signup trigger: profile (10 credits) + initial_grant ledger entry
-- -----------------------------------------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, credit_balance)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1), ''),
    10
  )
  on conflict (id) do nothing;

  insert into public.credit_transactions (user_id, amount, type)
  values (new.id, 10, 'initial_grant');

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 5. View: session_cards
--    security_invoker = true -> the caller's RLS applies to the underlying tables.
--    participant_count counts everyone who has not cancelled.
-- -----------------------------------------------------------------------------
create view public.session_cards
with (security_invoker = true)
as
select
  s.id,
  s.type,
  s.host_id,
  s.subject_id,
  s.title,
  s.description,
  s.tags,
  s.mode,
  s.location,
  s.meeting_url,
  s.start_at,
  s.end_at,
  s.capacity,
  s.credit_cost,
  s.status,
  s.created_at,
  sub.code      as subject_code,
  sub.name      as subject_name,
  sub.major     as subject_major,
  h.full_name   as host_name,
  h.avatar_url  as host_avatar_url,
  h.major       as host_major,
  (
    select count(*)
    from public.session_participants sp
    where sp.session_id = s.id
      and sp.status <> 'cancelled'
  ) as participant_count
from public.sessions s
join public.subjects sub on sub.id = s.subject_id
join public.profiles h   on h.id = s.host_id;

-- -----------------------------------------------------------------------------
-- 6. RPC: join_session
--    Single transaction. Locks the session row (serialises concurrent joins, so
--    capacity cannot be oversold) and the caller's profile row (balance safe).
--    Lock order is always: session -> profile.
-- -----------------------------------------------------------------------------
create function public.join_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_session public.sessions%rowtype;
  v_taken   integer;
  v_balance integer;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into v_session
  from public.sessions
  where id = p_session_id
  for update;

  if not found then
    raise exception 'Session not found' using errcode = 'P0002';
  end if;

  if v_session.status <> 'scheduled' then
    raise exception 'This session is no longer open for registration' using errcode = 'P0001';
  end if;

  if v_session.start_at <= now() then
    raise exception 'This session has already started' using errcode = 'P0001';
  end if;

  if v_session.host_id = v_uid then
    raise exception 'You cannot join your own session' using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from public.session_participants
    where session_id = p_session_id
      and user_id = v_uid
      and status <> 'cancelled'
  ) then
    raise exception 'You have already joined this session' using errcode = 'P0001';
  end if;

  select count(*) into v_taken
  from public.session_participants
  where session_id = p_session_id
    and status <> 'cancelled';

  if v_taken >= v_session.capacity then
    raise exception 'This session is full' using errcode = 'P0001';
  end if;

  select credit_balance into v_balance
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  if v_balance < v_session.credit_cost then
    raise exception 'Not enough credits (need %, have %)', v_session.credit_cost, v_balance
      using errcode = 'P0001';
  end if;

  insert into public.session_participants (session_id, user_id, status)
  values (p_session_id, v_uid, 'joined')
  on conflict (session_id, user_id)
  do update set status = 'joined', joined_at = now();

  if v_session.credit_cost > 0 then
    update public.profiles
    set credit_balance = credit_balance - v_session.credit_cost
    where id = v_uid;

    insert into public.credit_transactions (user_id, session_id, amount, type)
    values (v_uid, p_session_id, -v_session.credit_cost, 'join_spend');
  end if;

  return jsonb_build_object(
    'session_id',  p_session_id,
    'credits_spent', v_session.credit_cost,
    'new_balance', v_balance - v_session.credit_cost
  );
end;
$$;

revoke execute on function public.join_session(uuid) from public, anon;
grant  execute on function public.join_session(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 7. Row Level Security + grants
--    No policy references another table, so there is no policy recursion.
--    Cross-table rules live in join_session().
-- -----------------------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.subjects             enable row level security;
alter table public.sessions             enable row level security;
alter table public.session_participants enable row level security;
alter table public.credit_transactions  enable row level security;

-- Start from a clean privilege slate, then grant only what the app needs.
revoke all on public.profiles, public.subjects, public.sessions,
              public.session_participants, public.credit_transactions,
              public.session_cards
  from anon, authenticated;

grant select on public.profiles, public.subjects, public.sessions,
                public.session_participants, public.credit_transactions,
                public.session_cards
  to authenticated;

-- profiles: everyone signed in can read; users edit only their own row, and only
-- profile columns. credit_balance / id / created_at are NOT updatable by clients.
grant update (full_name, major, faculty, year, bio, avatar_url,
              interest_subject_ids, interest_tags, preferred_mode,
              preferred_slots, onboarded)
  on public.profiles to authenticated;

create policy profiles_select_authenticated on public.profiles
  for select to authenticated using (true);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- subjects: read-only.
create policy subjects_select_authenticated on public.subjects
  for select to authenticated using (true);

-- sessions: everyone signed in can read; hosts create their own scheduled sessions.
-- After creation hosts may only edit descriptive columns (capacity, cost, time and
-- status are locked so joined participants are never affected).
grant insert (type, host_id, subject_id, title, description, tags, mode, location,
              meeting_url, start_at, end_at, capacity, credit_cost)
  on public.sessions to authenticated;
grant update (title, description, tags, location, meeting_url)
  on public.sessions to authenticated;
grant delete on public.sessions to authenticated;

create policy sessions_select_authenticated on public.sessions
  for select to authenticated using (true);

create policy sessions_insert_own on public.sessions
  for insert to authenticated
  with check (host_id = (select auth.uid()) and status = 'scheduled');

create policy sessions_update_own on public.sessions
  for update to authenticated
  using (host_id = (select auth.uid()) and status = 'scheduled')
  with check (host_id = (select auth.uid()));

-- Deleting a session that has participants fails on the RESTRICT foreign key.
create policy sessions_delete_own on public.sessions
  for delete to authenticated
  using (host_id = (select auth.uid()));

-- session_participants: read-only for clients (seat counts, avatars). Writes via RPC.
create policy session_participants_select_authenticated on public.session_participants
  for select to authenticated using (true);

-- credit_transactions: users read only their own ledger. Writes via RPC / trigger.
create policy credit_transactions_select_own on public.credit_transactions
  for select to authenticated
  using (user_id = (select auth.uid()));

commit;
