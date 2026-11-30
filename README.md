# C.L.A.S.S. — Collaborative Learning & Academic Support System

Peer-learning web platform for university students (STACK 2026, Case 1: Smarter Campus and Learning).
Students can join structured **Mentor Classes** or start collaborative **Study Sessions**.

## Tech stack

- Next.js (App Router) + TypeScript
- Supabase (Auth, PostgreSQL, RLS, RPC)
- Tailwind CSS + shadcn/ui + lucide-react
- Deployed on Vercel

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase values
npm run dev
```

Open http://localhost:3000.

> Only synthetic data is used. Never commit `.env.local` or any key.
> `SUPABASE_SERVICE_ROLE_KEY` is for local scripts only and must never be exposed to the browser.

## Demo data and accounts

All data is synthetic. Seed it once your database migration (`supabase/migrations/001_initial_schema.sql`) has run:

```bash
# .env.local must contain NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
npm run seed
```

The seed script is idempotent. Re-running it re-bases session times on the current date and **resets the six demo users' participation and credits to the baseline**, which is useful before recording the demo.

| Account | Email | Password | Credits | Role in demo |
| --- | --- | --- | --- | --- |
| Raka Pradipta | `raka@class-demo.test` | `DemoPass123!` | 8 | Main learner (recommendation walkthrough) |
| Salsabila Putri | `salsabila@class-demo.test` | `DemoPass123!` | 4 | Learner and mentor (dual role) |

Other seeded personas (same password): `nadia@`, `bima@`, `dimas@`, `aurel@` at `class-demo.test`.

Time slots used for recommendations (Asia/Jakarta): morning 06-12, afternoon 12-15, evening 15-18, night 18-22.

## Project status

| Area | Status |
| --- | --- |
| Project scaffold, design tokens, env template | Done |
| Database schema, RLS, `join_session` RPC | Done |
| Seed data (9 subjects, 6 personas, 12 sessions) | Done |
| Onboarding, discovery, recommendation, session detail, create session, my sessions | Planned |

See `class_blueprint.md` for the full scope and roadmap.
