# J.A.R.V.I.S — Central Planner

Personal command center: calendar, private vault, habit tracker, to-do list and active folders.
Voice control (J.A.R.V.I.S) comes later.

## Run locally

```bash
npm install
npm run dev   # http://localhost:3000
```

Stack: Next.js (App Router) + TypeScript, plain CSS design tokens in `app/globals.css`.
Data is stored in the browser (localStorage). The vault is encrypted on-device with AES-GCM using a key derived from your master password (PBKDF2, 310k iterations); the password itself is never stored.

## Back-end (Supabase)

- Project: `lraqxgvfsuqxfixgkych`. Schema lives in `supabase/migrations/`, first-run setup function in `supabase/functions/owner/`.
- One table per section (todos, events, habits, folders, projects, appointments, vault). Row-level security: each row is readable and writable only by its owner. Only one account can ever exist.
- Sign-in is password only. On first visit the site asks you to choose it; Supabase stores only a hash.
- The vault is encrypted in the browser; the `vault` table holds only the encrypted blob.
- Env vars (see `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
