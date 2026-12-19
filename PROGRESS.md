# JARVIS — Build Progress

## Current Phase: 1 (Foundation) — IN PROGRESS

### What's Done
- [x] pnpm monorepo (apps/web, packages/core, packages/voice)
- [x] Next.js 15 + TypeScript strict + Tailwind v4 web app
- [x] Dark HUD design system (arc-reactor accent, responsive)
- [x] Supabase schema: 19 tables with RLS (migration files written)
- [x] Seed data: 6 IB subjects, 16 goals with milestones, 6 habits
- [x] Email/magic-link auth with protected routes + middleware
- [x] Command Center page with all placeholder cards
- [x] Arc-reactor voice button (visual only)
- [x] PWA manifest + service worker shell
- [x] CLAUDE.md, .env.example
- [x] Code pushed to GitHub
- [x] Build passes (`pnpm build`)

### What's Left (Phase 1)
- [ ] **Push migrations to Supabase** — see instructions below
- [ ] Deploy to Vercel
- [ ] Test auth flow end-to-end (send magic link, sign in, see Command Center)
- [ ] Verify seed data appears after first sign-in

### Instructions: Push Migrations to Supabase
The migration SQL files are ready in `supabase/migrations/`. To apply them to your hosted project:

**Easiest way (dashboard):**
1. Go to https://supabase.com/dashboard/project/lraqxgvfsuqxfixgkych/sql/new
2. Copy the contents of `supabase/migrations/20261219193446_initial_schema.sql`
3. Paste and click "Run"
4. Then copy `supabase/migrations/20261219193613_seed_data.sql` and run it too

**CLI way (from your MacBook):**
1. Clone the repo: `git clone https://github.com/CodingMaster12/Aksharan-main-tracker.git`
2. `cd Aksharan-main-tracker && npm install`
3. `npx supabase login`
4. `npx supabase link --project-ref lraqxgvfsuqxfixgkych`
5. `npx supabase db push --dry-run --remote` (preview)
6. `npx supabase db push --yes --remote` (apply)

### Known Issues
- PWA icons are SVG placeholders (need PNG 192×192 and 512×512 for proper install)
- No `next-env.d.ts` auto-generation (committed the one Next.js generated)

### Decisions Made
- Tailwind CSS v4 (latest, uses `@theme` instead of `tailwind.config.ts`)
- shadcn/ui theming done via CSS custom properties in globals.css
- Seed data auto-inserted via Postgres trigger on profile creation (runs once per user)
- Using `uuid-ossp` extension for UUID generation

## Phase 2: Tasks + Planner (not started)
## Phase 3: Agent core in chat (not started)
