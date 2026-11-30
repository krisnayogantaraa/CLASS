/**
 * Synthetic seed data for C.L.A.S.S.
 *
 * Usage:  npm run seed
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local.
 * The service role key is used locally only and must never reach the browser.
 *
 * Idempotent: safe to re-run.
 *  - subjects      upserted by code
 *  - demo users    created if missing, otherwise reused (password is re-synced)
 *  - sessions      upserted by fixed UUID; times are re-based on the current time
 *  - participants  RESET for the 6 demo users to the baseline below
 *  - credit ledger RESET for the 6 demo users, balances recomputed from the ledger
 *
 * Re-running therefore restores the demo accounts to a known baseline, which is
 * handy before recording the demo video. Everything here is fictional.
 *
 * Time slots used by the recommendation engine (Asia/Jakarta, 24h):
 *   morning 06-12 | afternoon 12-15 | evening 15-18 | night 18-22
 */

import { createClient } from "@supabase/supabase-js";
import type {
  Database,
  PreferredMode,
  SessionMode,
  SessionType,
  TimeSlot,
  SessionStatus,
} from "../lib/types/database";

// -----------------------------------------------------------------------------
// Config
// -----------------------------------------------------------------------------
const DEMO_PASSWORD = "DemoPass123!";
const EMAIL_DOMAIN = "class-demo.test";
const INITIAL_CREDITS = 10;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Add both to .env.local.",
  );
  process.exit(1);
}

const supabase = createClient<Database>(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// -----------------------------------------------------------------------------
// Time helpers (all session times are expressed in Asia/Jakarta, UTC+7, no DST)
// -----------------------------------------------------------------------------
const NOW = new Date();
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

/** ISO timestamp for "dayOffset days from today at HH:MM Jakarta time". */
function at(dayOffset: number, hhmm: string): string {
  const jakartaDate = new Date(NOW.getTime() + JAKARTA_OFFSET_MS + dayOffset * DAY_MS)
    .toISOString()
    .slice(0, 10);
  return new Date(`${jakartaDate}T${hhmm}:00+07:00`).toISOString();
}

function plusMinutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60 * 1000).toISOString();
}

// -----------------------------------------------------------------------------
// Data: subjects
// -----------------------------------------------------------------------------
type SubjectSeed = { code: string; name: string; major: string; faculty: string };

const SUBJECTS: SubjectSeed[] = [
  { code: "CS201", name: "Algorithms and Data Structures", major: "Computer Science", faculty: "School of Computing" },
  { code: "CS220", name: "Object-Oriented Programming", major: "Computer Science", faculty: "School of Computing" },
  { code: "IS230", name: "Database Systems", major: "Information Systems", faculty: "School of Computing" },
  { code: "MA101", name: "Calculus I", major: "Mathematics", faculty: "Faculty of Science" },
  { code: "MA210", name: "Discrete Mathematics", major: "Mathematics", faculty: "Faculty of Science" },
  { code: "ST210", name: "Probability and Statistics", major: "Mathematics", faculty: "Faculty of Science" },
  { code: "PH101", name: "Physics I", major: "Physics", faculty: "Faculty of Science" },
  { code: "EE201", name: "Electric Circuits", major: "Electrical Engineering", faculty: "School of Engineering" },
  { code: "DS101", name: "Introduction to Design", major: "Industrial Engineering", faculty: "School of Engineering" },
];

// -----------------------------------------------------------------------------
// Data: personas
// -----------------------------------------------------------------------------
type PersonaKey = "raka" | "nadia" | "bima" | "salsabila" | "dimas" | "aurel";

type PersonaSeed = {
  key: PersonaKey;
  fullName: string;
  major: string;
  faculty: string;
  year: number;
  bio: string;
  interestSubjectCodes: string[];
  interestTags: string[];
  preferredMode: PreferredMode;
  preferredSlots: TimeSlot[];
};

const PERSONAS: PersonaSeed[] = [
  {
    key: "raka",
    fullName: "Raka Pradipta",
    major: "Computer Science",
    faculty: "School of Computing",
    year: 2025,
    bio: "First-year CS student who prefers evening online study groups.",
    interestSubjectCodes: ["CS201", "MA210", "ST210"],
    interestTags: ["graph", "recursion", "algorithms"],
    preferredMode: "online",
    preferredSlots: ["night"],
  },
  {
    key: "nadia",
    fullName: "Nadia Kusumawati",
    major: "Computer Science",
    faculty: "School of Computing",
    year: 2023,
    bio: "Senior CS student and teaching assistant for algorithms.",
    interestSubjectCodes: ["CS201", "CS220", "IS230"],
    interestTags: ["java", "algorithms", "trees"],
    preferredMode: "online",
    preferredSlots: ["night"],
  },
  {
    key: "bima",
    fullName: "Bima Santoso",
    major: "Mathematics",
    faculty: "Faculty of Science",
    year: 2023,
    bio: "Math major who enjoys explaining proofs and calculus tricks.",
    interestSubjectCodes: ["MA101", "MA210"],
    interestTags: ["proofs", "integration"],
    preferredMode: "offline",
    preferredSlots: ["morning", "afternoon"],
  },
  {
    key: "salsabila",
    fullName: "Salsabila Putri",
    major: "Information Systems",
    faculty: "School of Computing",
    year: 2024,
    bio: "Learns statistics, mentors database design. Happy to switch roles.",
    interestSubjectCodes: ["ST210", "IS230"],
    interestTags: ["sql", "probability"],
    preferredMode: "any",
    preferredSlots: ["night"],
  },
  {
    key: "dimas",
    fullName: "Dimas Haryanto",
    major: "Electrical Engineering",
    faculty: "School of Engineering",
    year: 2024,
    bio: "Likes group problem solving after class, usually on campus.",
    interestSubjectCodes: ["PH101", "MA101", "EE201"],
    interestTags: ["mechanics", "circuits"],
    preferredMode: "offline",
    preferredSlots: ["evening"],
  },
  {
    key: "aurel",
    fullName: "Aurel Wijaya",
    major: "Industrial Engineering",
    faculty: "School of Engineering",
    year: 2025,
    bio: "Prefers early-afternoon study sessions at the library.",
    interestSubjectCodes: ["ST210", "MA101"],
    interestTags: ["probability", "calculus"],
    preferredMode: "offline",
    preferredSlots: ["afternoon"],
  },
];

const emailOf = (key: PersonaKey) => `${key}@${EMAIL_DOMAIN}`;

// -----------------------------------------------------------------------------
// Data: sessions (fixed UUIDs make upserts idempotent)
// -----------------------------------------------------------------------------
type SessionSeed = {
  id: string;
  type: SessionType;
  host: PersonaKey;
  subjectCode: string;
  title: string;
  description: string;
  tags: string[];
  mode: SessionMode;
  location: string | null;
  meetingUrl: string | null;
  dayOffset: number;
  startTime: string; // HH:MM Jakarta
  durationMinutes: number;
  capacity: number;
  creditCost: number;
  status: SessionStatus;
  participants: PersonaKey[];
};

const sid = (n: number) => `c1a55000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const SESSIONS: SessionSeed[] = [
  {
    id: sid(1),
    type: "mentor_class",
    host: "nadia",
    subjectCode: "CS201",
    title: "Midterm Review: Trees and Graphs",
    description:
      "Walk through the most common midterm problems on binary trees, BFS, and DFS. Bring your own past papers; we solve three together and you attempt two on your own.",
    tags: ["graph", "recursion", "tree"],
    mode: "online",
    location: null,
    meetingUrl: "https://meet.example.com/class-trees-graphs",
    dayOffset: 1,
    startTime: "19:30",
    durationMinutes: 90,
    capacity: 8,
    creditCost: 2,
    status: "scheduled",
    participants: ["salsabila", "aurel"],
  },
  {
    id: sid(2),
    type: "mentor_class",
    host: "nadia",
    subjectCode: "CS220",
    title: "OOP from Scratch: Inheritance and Polymorphism",
    description:
      "A gentle introduction to class hierarchies, method overriding, and interfaces with small Java examples you can run yourself.",
    tags: ["java", "inheritance", "polymorphism"],
    mode: "online",
    location: null,
    meetingUrl: "https://meet.example.com/class-oop-basics",
    dayOffset: 4,
    startTime: "19:00",
    durationMinutes: 90,
    capacity: 10,
    creditCost: 2,
    status: "scheduled",
    participants: ["aurel"],
  },
  {
    id: sid(3),
    type: "mentor_class",
    host: "bima",
    subjectCode: "MA210",
    title: "Induction and Recurrence Relations Workshop",
    description:
      "Practice writing clean induction proofs and solving linear recurrences. Paper and pen only, no laptops needed.",
    tags: ["induction", "recurrence", "proofs"],
    mode: "offline",
    location: "Main Library 3rd Floor",
    meetingUrl: null,
    dayOffset: 2,
    startTime: "16:00",
    durationMinutes: 90,
    capacity: 8,
    creditCost: 1,
    status: "scheduled",
    participants: ["salsabila", "aurel", "dimas"],
  },
  {
    id: sid(4),
    type: "mentor_class",
    host: "bima",
    subjectCode: "MA101",
    title: "Calculus: Integration by Parts, Fast",
    description:
      "A focused hour on choosing u and dv, tabular integration, and the usual exam traps. Includes a short problem set.",
    tags: ["integration", "calculus", "practice"],
    mode: "offline",
    location: "Engineering Hall Room 204",
    meetingUrl: null,
    dayOffset: 3,
    startTime: "10:00",
    durationMinutes: 60,
    capacity: 5,
    creditCost: 1,
    status: "scheduled",
    participants: ["dimas", "aurel", "salsabila", "nadia"],
  },
  {
    id: sid(5),
    type: "mentor_class",
    host: "salsabila",
    subjectCode: "IS230",
    title: "Database Normalization and ERD for Your Project",
    description:
      "Turn a messy spreadsheet into a normalized schema step by step, then draw the ERD. Bring your own project idea.",
    tags: ["normalization", "erd", "sql"],
    mode: "online",
    location: null,
    meetingUrl: "https://meet.example.com/class-db-design",
    dayOffset: 2,
    startTime: "20:00",
    durationMinutes: 90,
    capacity: 6,
    creditCost: 2,
    status: "scheduled",
    participants: ["dimas", "nadia"],
  },
  {
    id: sid(6),
    type: "mentor_class",
    host: "salsabila",
    subjectCode: "ST210",
    title: "Probability Quiz Prep: Discrete Distributions",
    description:
      "Binomial, geometric, and Poisson distributions with timed practice questions. This class is full.",
    tags: ["distributions", "probability", "quiz"],
    mode: "online",
    location: null,
    meetingUrl: "https://meet.example.com/class-prob-quiz",
    dayOffset: 5,
    startTime: "19:00",
    durationMinutes: 60,
    capacity: 4,
    creditCost: 1,
    status: "scheduled",
    participants: ["dimas", "aurel", "bima", "nadia"],
  },
  {
    id: sid(7),
    type: "study_session",
    host: "dimas",
    subjectCode: "PH101",
    title: "Physics I Homework Session",
    description:
      "Casual group session to work through this week's mechanics problem set together. Everyone is welcome.",
    tags: ["homework", "mechanics", "kinematics"],
    mode: "offline",
    location: "Student Commons",
    meetingUrl: null,
    dayOffset: 1,
    startTime: "15:30",
    durationMinutes: 90,
    capacity: 6,
    creditCost: 0,
    status: "scheduled",
    participants: ["aurel", "bima"],
  },
  {
    id: sid(8),
    type: "study_session",
    host: "aurel",
    subjectCode: "ST210",
    title: "Probability Review: Chapter 3 Before the Quiz",
    description:
      "Quick peer review of conditional probability and Bayes' rule using last year's practice questions.",
    tags: ["probability", "bayes", "quiz"],
    mode: "offline",
    location: "Library Group Study Room B",
    meetingUrl: null,
    dayOffset: 2,
    startTime: "13:00",
    durationMinutes: 75,
    capacity: 5,
    creditCost: 0,
    status: "scheduled",
    participants: ["salsabila", "dimas"],
  },
  {
    id: sid(9),
    type: "study_session",
    host: "raka",
    subjectCode: "MA210",
    title: "Graph Problems Grind (Pomodoro)",
    description:
      "Four 25-minute focus rounds of graph theory problems with short breaks. Share your approach after each round.",
    tags: ["graph", "pomodoro", "practice"],
    mode: "online",
    location: null,
    meetingUrl: "https://meet.example.com/study-graph-grind",
    dayOffset: 3,
    startTime: "20:00",
    durationMinutes: 120,
    capacity: 6,
    creditCost: 0,
    status: "scheduled",
    participants: ["nadia", "salsabila"],
  },
  {
    id: sid(10),
    type: "study_session",
    host: "dimas",
    subjectCode: "EE201",
    title: "Circuit Analysis: Thevenin and Norton",
    description:
      "Work through equivalent-circuit problems together and compare solution methods.",
    tags: ["circuits", "thevenin", "norton"],
    mode: "online",
    location: null,
    meetingUrl: "https://meet.example.com/study-circuits",
    dayOffset: 6,
    startTime: "16:00",
    durationMinutes: 90,
    capacity: 6,
    creditCost: 0,
    status: "scheduled",
    participants: ["bima"],
  },
  // Completed sessions: raw material for Final Day (attendance, reviews, settlement).
  // Participants stay in 'joined' status on purpose; confirming attendance is a Final Day feature.
  {
    id: sid(11),
    type: "mentor_class",
    host: "nadia",
    subjectCode: "CS201",
    title: "Recursion and Backtracking Clinic",
    description:
      "Recursion patterns, memoization, and a classic backtracking problem solved live.",
    tags: ["recursion", "backtracking", "algorithms"],
    mode: "online",
    location: null,
    meetingUrl: "https://meet.example.com/class-recursion",
    dayOffset: -3,
    startTime: "19:00",
    durationMinutes: 90,
    capacity: 10,
    creditCost: 2,
    status: "completed",
    participants: ["raka", "salsabila", "dimas", "bima"],
  },
  {
    id: sid(12),
    type: "study_session",
    host: "aurel",
    subjectCode: "MA101",
    title: "Calculus Limits Practice",
    description: "Peer practice session on limits, continuity, and squeeze theorem problems.",
    tags: ["limits", "calculus", "practice"],
    mode: "offline",
    location: "Library Group Study Room B",
    meetingUrl: null,
    dayOffset: -5,
    startTime: "13:00",
    durationMinutes: 75,
    capacity: 6,
    creditCost: 0,
    status: "completed",
    participants: ["raka", "dimas", "bima"],
  },
];

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------
function fail(step: string, error: { message: string } | null): asserts error is null {
  if (error) {
    console.error(`\n[seed] ${step} failed: ${error.message}`);
    process.exit(1);
  }
}

async function findUserIdByEmail(email: string): Promise<string | null> {
  const perPage = 200;
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    fail("list users", error);
    const match = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (match) return match.id;
    if (data.users.length < perPage) return null;
  }
  return null;
}

async function ensureUser(persona: PersonaSeed): Promise<string> {
  const email = emailOf(persona.key);
  const existingId = await findUserIdByEmail(email);

  if (existingId) {
    const { error } = await supabase.auth.admin.updateUserById(existingId, {
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: persona.fullName },
    });
    fail(`update user ${email}`, error);
    return existingId;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: persona.fullName },
  });
  fail(`create user ${email}`, error);
  return data.user!.id;
}

// -----------------------------------------------------------------------------
// Main
// -----------------------------------------------------------------------------
async function main() {
  console.log("[seed] Seeding C.L.A.S.S. synthetic data...");

  // 1. Subjects
  {
    const { error } = await supabase.from("subjects").upsert(SUBJECTS, { onConflict: "code" });
    fail("upsert subjects", error);
  }
  const { data: subjectRows, error: subjectErr } = await supabase
    .from("subjects")
    .select("id, code");
  fail("read subjects", subjectErr);
  const subjectId = new Map(subjectRows!.map((s) => [s.code, s.id]));
  const subjectIdOf = (code: string) => {
    const id = subjectId.get(code);
    if (id === undefined) throw new Error(`Unknown subject code: ${code}`);
    return id;
  };
  console.log(`[seed] subjects: ${SUBJECTS.length}`);

  // 2. Demo users + profiles
  const userId = new Map<PersonaKey, string>();
  for (const p of PERSONAS) {
    const id = await ensureUser(p);
    userId.set(p.key, id);

    // The signup trigger creates the profile row; upsert covers the case where it did not run.
    const { error } = await supabase.from("profiles").upsert(
      {
        id,
        full_name: p.fullName,
        major: p.major,
        faculty: p.faculty,
        year: p.year,
        bio: p.bio,
        interest_subject_ids: p.interestSubjectCodes.map(subjectIdOf),
        interest_tags: p.interestTags,
        preferred_mode: p.preferredMode,
        preferred_slots: p.preferredSlots,
        onboarded: true,
      },
      { onConflict: "id" },
    );
    fail(`upsert profile ${p.key}`, error);
  }
  const demoIds = [...userId.values()];
  const uid = (key: PersonaKey) => userId.get(key)!;
  console.log(`[seed] demo users: ${PERSONAS.length} (@${EMAIL_DOMAIN})`);

  // 3. Clean up any extra non-seed sessions created by demo users, then upsert baseline sessions
  {
    const seedSessionIds = new Set(SESSIONS.map((s) => s.id));
    const { data: demoHostedSessions, error: fetchErr } = await supabase
      .from("sessions")
      .select("id")
      .in("host_id", demoIds);
    fail("fetch demo-hosted sessions", fetchErr);

    const extraSessionIds = (demoHostedSessions ?? [])
      .map((row) => row.id)
      .filter((id) => !seedSessionIds.has(id));

    if (extraSessionIds.length > 0) {
      // Remove participants first to satisfy ON DELETE RESTRICT on session_participants.session_id.
      const { error: epErr } = await supabase
        .from("session_participants")
        .delete()
        .in("session_id", extraSessionIds);
      fail("delete extra session participants", epErr);

      const { error: etErr } = await supabase
        .from("credit_transactions")
        .delete()
        .in("session_id", extraSessionIds);
      fail("delete extra session transactions", etErr);

      const { error: esErr } = await supabase
        .from("sessions")
        .delete()
        .in("id", extraSessionIds);
      fail("delete extra demo sessions", esErr);

      console.log(`[seed] removed extra demo sessions: ${extraSessionIds.length}`);
    }

    const rows = SESSIONS.map((s) => {
      const start = at(s.dayOffset, s.startTime);
      return {
        id: s.id,
        type: s.type,
        host_id: uid(s.host),
        subject_id: subjectIdOf(s.subjectCode),
        title: s.title,
        description: s.description,
        tags: s.tags,
        mode: s.mode,
        location: s.location,
        meeting_url: s.meetingUrl,
        start_at: start,
        end_at: plusMinutes(start, s.durationMinutes),
        capacity: s.capacity,
        credit_cost: s.creditCost,
        status: s.status,
      };
    });
    const { error } = await supabase.from("sessions").upsert(rows, { onConflict: "id" });
    fail("upsert sessions", error);
  }
  console.log(`[seed] sessions: ${SESSIONS.length}`);

  // 4. Reset participation + ledger of the demo users to the baseline
  {
    const { error: pErr } = await supabase
      .from("session_participants")
      .delete()
      .in("user_id", demoIds);
    fail("reset participants", pErr);

    const { error: lErr } = await supabase
      .from("credit_transactions")
      .delete()
      .in("user_id", demoIds);
    fail("reset ledger", lErr);
  }

  const participantRows: Database["public"]["Tables"]["session_participants"]["Insert"][] = [];
  const ledgerRows: Database["public"]["Tables"]["credit_transactions"]["Insert"][] = [];
  const balance = new Map<PersonaKey, number>(PERSONAS.map((p) => [p.key, INITIAL_CREDITS]));

  for (const p of PERSONAS) {
    ledgerRows.push({
      user_id: uid(p.key),
      amount: INITIAL_CREDITS,
      type: "initial_grant",
      created_at: new Date(NOW.getTime() - 14 * DAY_MS).toISOString(),
    });
  }

  SESSIONS.forEach((s, sIndex) => {
    const start = new Date(at(s.dayOffset, s.startTime)).getTime();
    s.participants.forEach((who, pIndex) => {
      // Completed sessions were joined 2 days before they started; upcoming ones recently.
      const joinedAt = new Date(
        s.status === "completed"
          ? start - 2 * DAY_MS
          : NOW.getTime() - (2 + sIndex * 2 + pIndex) * HOUR_MS,
      ).toISOString();

      participantRows.push({
        session_id: s.id,
        user_id: uid(who),
        status: "joined",
        joined_at: joinedAt,
      });

      if (s.creditCost > 0) {
        ledgerRows.push({
          user_id: uid(who),
          session_id: s.id,
          amount: -s.creditCost,
          type: "join_spend",
          created_at: joinedAt,
        });
        balance.set(who, balance.get(who)! - s.creditCost);
      }
    });
  });

  for (const [who, value] of balance) {
    if (value < 0) throw new Error(`Seed baseline gives ${who} a negative balance (${value})`);
  }

  {
    const { error } = await supabase.from("session_participants").insert(participantRows);
    fail("insert participants", error);
    const { error: lErr } = await supabase.from("credit_transactions").insert(ledgerRows);
    fail("insert ledger", lErr);
  }

  // 5. Balances = initial grant + ledger, computed above
  for (const p of PERSONAS) {
    // Upsert (Insert type) because credit_balance is not part of the client-facing Update type.
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: uid(p.key), credit_balance: balance.get(p.key)! }, { onConflict: "id" });
    fail(`update balance ${p.key}`, error);
  }
  console.log(`[seed] participants: ${participantRows.length}, ledger rows: ${ledgerRows.length}`);

  // 6. Summary
  console.log("\n[seed] Demo accounts (password for all: " + DEMO_PASSWORD + ")");
  for (const p of PERSONAS) {
    console.log(
      `  ${emailOf(p.key).padEnd(32)} ${p.fullName.padEnd(20)} credits: ${balance.get(p.key)}`,
    );
  }
  console.log("\n[seed] Done.");
}

main().catch((err) => {
  console.error("\n[seed] Unexpected error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
