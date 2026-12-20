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
