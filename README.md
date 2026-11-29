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

## Project status

| Area | Status |
| --- | --- |
| Project scaffold, design tokens, env template | Done |
| Database schema, RLS, `join_session` RPC | Planned |
| Seed data | Planned |
| Onboarding, discovery, recommendation, session detail, create session, my sessions | Planned |

See `class_blueprint.md` for the full scope and roadmap.
