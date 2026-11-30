# C.L.A.S.S. — Collaborative Learning & Academic Support System

**Team:** TRIFOLD OVERLORD  
**Competition:** STACK 2026 (GDGoC ITB) — Case 1: *Smarter Campus and Learning*

C.L.A.S.S. is a peer-learning web platform for undergraduate students where every account can act as a **Learner**, a **Peer Mentor**, or both. It brings together two core campus learning formats:

- **Mentor Classes:** Structured sessions hosted by peer mentors (defined subject, schedule, online/offline mode, seat capacity, and 1–5 non-monetary registration credits).
- **Study Sessions:** Free, collaborative study groups initiated by learners without a dedicated mentor.

---

## Live Deployment

- **Production URL:** `[https://class-peach-three.vercel.app/](https://class-peach-three.vercel.app/)`

---

## Demo Accounts (100% Synthetic Data)

All accounts, courses, schedules, and campus room names in this repository and live deployment are **100% synthetic**—no real student personal data is used. The `/login` page also provides 1-click fill buttons for the two primary demo accounts below.

| Persona | Email | Password | Initial Credits | Demo Role |
| --- | --- | --- | --- | --- |
| **Raka Pradipta** | `raka@class-demo.test` | `DemoPass123!` | 8 | Primary Learner (Rule-based recommendations & atomic Join flow) |
| **Salsabila Putri** | `salsabila@class-demo.test` | `DemoPass123!` | 4 | Dual-Role Learner + Mentor (My Sessions, Credit History & Create Session) |

Additional seeded personas (same password `DemoPass123!`): `nadia@class-demo.test`, `bima@class-demo.test`, `dimas@class-demo.test`, and `aurel@class-demo.test`.

---

## Feature Scope: Built (Semifinal MVP) vs. Planned (Final Day)

To adhere strictly to STACK 2026 rules, this submission delivers one complete, stable end-to-end core user flow for the Semifinal while intentionally reserving three substantive post-session features for Final Day development. No fake buttons or placeholder UI are included for unbuilt features.

### Built — Semifinal MVP

| Feature | Implementation Summary |
| --- | --- |
| **Authentication & Route Protection** | Email/password auth via Supabase Auth SSR cookies (`proxy.ts`); unauthenticated users redirect to `/login`, incomplete profiles redirect to `/onboarding`. |
| **Onboarding & Profile (`/onboarding`, `/profile`)** | Captures major, class year, bio, target subjects, topic tags, preferred mode (`online`/`offline`/`any`), and preferred WIB time slots. |
| **Card-Based Discovery (`/discover`)** | Unified card grid for Mentor Classes and Study Sessions with type tabs, subject filter chips, and keyword search. |
| **Rule-Based Recommendation Engine (`lib/recommendation.ts`)** | Pure TypeScript 7-rule transparent scoring (0–100) with explicit reason chips and a popular-session cold-start fallback. |
| **Session Detail & Atomic Join (`/sessions/[id]`)** | 2-column detail view with seat progress bar, participant list, and atomic registration via PostgreSQL RPC `join_session` (`SELECT ... FOR UPDATE`). |
| **Create Session (`/sessions/new`)** | Unified form toggling between Mentor Class (1–5 credits) and Study Session (always free), with WIB schedule validation and duration presets. |
| **My Sessions & Credit History (`/my-sessions`)** | Current shared credit balance, last 5 ledger entries from `credit_transactions`, and `Enrolled` / `Hosting` tabs split into Upcoming vs. Past & Completed. |

### Planned — Final Day Tasks (December 16, 2026)

| Task | Planned Scope |
| --- | --- |
| **B1 — Post-Session Lifecycle: Attendance, Rating & Review** | Host marks session completed, 6-digit check-in code for participant attendance confirmation, and verified 1–5 star ratings + written reviews (`reviews` table + RPCs). |
| **B2 — Credit Settlement & Mentor Ranking** | Automated credit payout to mentors upon session completion (`cost × attended learners`), cancellation refunds, and `/mentors` leaderboard view (`mentor_rankings`) ranked by Bayesian rating, completed classes, and attendance rate. |
| **B3 — Rule-Based Recommendation v2** | Extend `lib/recommendation.ts` with past-subject history, mentor rating boost, schedule-conflict penalty against enrolled sessions, and an expandable score breakdown panel. |

---

## Tech Stack & Architecture

- **Frontend:** Next.js (App Router) + React + TypeScript
- **Styling & UI:** Tailwind CSS + shadcn/ui primitives + `lucide-react` icons
- **Backend & Database:** Supabase (PostgreSQL, Auth with `@supabase/ssr`, Row Level Security, Database Views, and `SECURITY DEFINER` RPC)
- **Hosting:** Vercel

### Database & Security Design

- **Core Tables:** `profiles`, `subjects`, `sessions`, `session_participants`, `credit_transactions`, plus `session_cards` view (`security_invoker = true`).
- **Non-Recursive RLS:** Policies never cross-reference other RLS-protected tables; cross-table invariants live inside RPCs.
- **Credit Integrity:** Direct client updates to `profiles.credit_balance` are revoked at the column-grant level. Registration, capacity locking, balance deduction, and ledger logging execute atomically inside `public.join_session(p_session_id uuid)`.

### Rule-Based Recommendation Engine (`lib/recommendation.ts`)

1. **Hard Filter:** Keeps only `scheduled`, upcoming (`start_at > now`), non-full sessions that the user is neither hosting nor already enrolled in.
2. **Transparent Additive Scoring (Max 100 pts):**

| Rule | Criterion | Points | Reason Chip |
| --- | --- | --- | --- |
| **R1** | Session subject is in user's target subjects | `35` | `Target Subject` |
| **R2** | Session subject matches user's major | `15` | `Same Major` |
| **R3** | Overlapping topic tags (case-insensitive) | `5/tag (max 15)` | `Topics: ...` |
| **R4** | Matches preferred mode (`any` awards 10) | `15` (or `10`) | `Online` / `Offline` |
| **R5** | Start hour falls in user's preferred WIB slot | `10` | `Morning` / `Afternoon` / `Evening` / `Night Slot` |
| **R6** | Starts within the next 72 hours | `5` | `Starting Soon` |
| **R7** | At least 30% of seats remain open | `5` | `Seats Available` |

3. **Ranking & Cold Start:** Sorts by score descending (tie-breaker: earliest `start_at`), returns up to 6 sessions with `score >= 40`. If fewer than 3 sessions qualify, pads the list with the most popular upcoming sessions labeled `Popular`.

---

## Local Setup & Seeding

### Prerequisites

- Node.js 20+
- A Supabase project (disable **Confirm email** under *Authentication → Providers → Email* for smooth local/demo signup)

### Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase keys (`.env.local` is gitignored; never commit secrets):
   ```bash
   cp .env.example .env.local
   ```
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Supabase anon/publishable key
   - `SUPABASE_SERVICE_ROLE_KEY` — Local-only key for `npm run seed` (never expose with `NEXT_PUBLIC_`)

3. **Run database migration:**
   Execute [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) once in the Supabase Dashboard SQL Editor.

4. **Seed synthetic data (idempotent):**
   ```bash
   npm run seed
   ```
   Seeds 9 subjects, 6 demo personas, 12 sessions (including 2 `completed` sessions reserved for Final Day testing), initial enrollments, and consistent credit ledger entries. Re-running resets the 6 demo users to the clean baseline.

5. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Third-Party Resources & Material AI Assistance Disclosure

### Third-Party Libraries & Platforms
- **Next.js** & **React** — Application framework and UI runtime
- **Tailwind CSS** & **tailwindcss-animate** — Utility-first styling
- **shadcn/ui** & **Radix UI** — Accessible UI primitives
- **Lucide React** — Open-source icon library
- **Supabase** (`@supabase/supabase-js`, `@supabase/ssr`) — PostgreSQL database, authentication, and serverless RPCs
- **Vercel** — Frontend deployment and preview hosting
- **tsx** — Local TypeScript execution for the synthetic seed script

### Material AI Assistance Disclosure
In accordance with competition transparency guidelines, AI tools were used as development and writing assistants during this project:
- **Google Gemini:** Proposal review, rubric alignment, English copy-editing, and documentation drafting.
- **Antigravity (Claude Opus 5.5, Claude Sonnet 5.5, Gemini 4):** Technical blueprint analysis, SQL schema/RLS drafting, MVP scope planning, QA testing, and full-stack coding assistance.

All architectural decisions, database migrations, security policies, feature scopes, and end-to-end testing were reviewed, verified, and integrated by the team.
