# JARVIS — Claude Code Instructions

## Stack
- **Monorepo:** pnpm workspaces
- **Web:** Next.js 15 (App Router) + TypeScript (strict) + Tailwind CSS v4 + shadcn/ui
- **Backend:** Supabase (Postgres, Auth, Realtime, Edge Functions) — free tier
- **AI:** Claude API with tool use (Phase 3+)
- **Voice:** openWakeWord ONNX + custom clap detection (Phase 6+)
- **Android:** Capacitor (Phase 7)
- **Mac:** Electron menu-bar app (Phase 8)

## Folder layout
```
apps/web/           Next.js web app (PWA)
apps/android/       Capacitor Android app (Phase 7)
apps/mac/           Electron menu-bar helper (Phase 8)
packages/core/      Shared types, tool definitions, agent logic
packages/voice/     Wake word + clap detection
supabase/           Migrations, config, edge functions
```

## Commands
```bash
pnpm dev            # Run the web app (from repo root)
pnpm build          # Production build
pnpm lint           # Lint
```

## Coding conventions
- TypeScript strict mode everywhere
- Keep code simple and readable; comment only non-obvious things
- Secrets only in `.env.local` (gitignored) and server-side code
- All agent actions are typed tool calls defined once in `packages/core`
- Supabase RLS on every table (user_id = auth.uid())

## Working rules
- Build ONE phase per session (see JARVIS_SPEC.md Section 10)
- Start each phase with a plan; wait for "go"
- End each phase: runs locally, manual test checklist, git commit, PROGRESS.md updated
- Confirm-first: JARVIS never creates/edits/deletes data without user confirmation
- Budget: under $10/month total; Claude API is the only paid service
- Never delete user data or run destructive DB commands without asking

## Design system
- Dark HUD theme: background #0a0a0f, arc-reactor accent #00b4d8
- Font: Inter (sans), JetBrains Mono (mono)
- shadcn/ui components, themed dark
- Responsive: phone + laptop widths

## Supabase
- Project ref: `lraqxgvfsuqxfixgkych`
- Migrations in `supabase/migrations/`
- Use `npx supabase migration new <name>` for new migrations
- Push with `npx supabase db push --yes --remote` (dry-run first)
