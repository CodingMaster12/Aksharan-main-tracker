# J.A.R.V.I.S. — Personal Operating System
### Product spec v1.0 · Dec 2026

> **What this file is:** the source of truth for the build. Put it in the repo root as `JARVIS_SPEC.md`. Claude Code reads it before every phase. Claude Duet uses it to track the roadmap. When a decision changes, change it here first.

---

## 0. Vision

One system, two screens (MacBook + Samsung phone), one voice. JARVIS is the single place where IB school responsibilities and personal ambitions live together, and the voice agent is the front door to all of it. You talk or type; JARVIS works out what you mean, **reads back what it's about to do, and does it when you confirm**.

**North-star outcomes**
- IB Diploma: **45/45** (6 subjects × 7 + 3 core points from TOK + EE)
- Everything on the "before uni apps" list (Section 5) completed or measurably advanced before applications open

**Design principles**
1. **Zero-friction capture.** Saying or typing a thing must take under 5 seconds. Sorting it is JARVIS's job.
2. **Confirm before changing anything.** JARVIS never creates, edits or deletes data without a one-tap / one-word "yes". Confirming must be fast (see §2.3).
3. **Everything ladders up.** Every task links to a subject, goal, project or habit, so the dashboard shows progress toward 45 and toward each dream.
4. **IB first in crunch weeks.** When IB deadlines collide with side projects, JARVIS protects the IB deadline and says so.
5. **Free-tier first.** Total running cost **under $10/month** (§8).
6. **Built for a beginner.** Simple, well-documented choices over clever ones. Every phase ends with something you can open and use.

---

## 1. Platforms & architecture

| Layer | Choice | Why |
|---|---|---|
| Web app | **Next.js (App Router) + TypeScript + Tailwind + shadcn/ui**, installable as a PWA | One codebase for Mac and phone |
| Backend / DB / auth / sync | **Supabase** free tier (Postgres, Auth, Realtime, Edge Functions) | Mac ↔ phone sync in real time; row-level security |
| AI brain | **Claude API with tool use**. Cheapest current Claude model for everyday commands; a stronger model only for `plan_week` and the weekly review | Keeps cost under budget |
| Speech-to-text | **Free, on-device first:** Web Speech API in Chrome; Android's built-in SpeechRecognizer in the Android app; macOS dictation / on-device Whisper (whisper.cpp) in the Mac helper | $0 |
| Text-to-speech | **Free system voices** (browser `speechSynthesis`, Android TTS, macOS `say`), British English voice selected | $0; a paid voice can be a later upgrade |
| Wake word | **openWakeWord** pretrained **"hey jarvis"** ONNX model, run on-device (onnxruntime-web in the browser/Mac, onnxruntime-android on the phone) | Nothing leaves the device until you wake it |
| Clap detection | Custom on-device transient detector (§2.2) | Small DSP job |
| Android app | **Capacitor** wrapping the web app + a custom native plugin for a **microphone foreground service** (always-on listening with a persistent notification) | A browser tab can't listen when the phone is locked |
| Mac | **Electron menu-bar helper** (JavaScript only, beginner-friendly): always-on mic, global hotkey, quick-capture box, opens the web app | Same reason |
| Texting | **JARVIS's own in-app chat** (no WhatsApp/Telegram/SMS) + fast-capture surfaces (§3) | No third-party dependency or policy risk |
| Calendar | Google Calendar 2-way sync (optional phase) | |
| School data | **Manual capture** by voice, chat, or photo of an assignment sheet/whiteboard (no ManageBac/Classroom integration) | |

**Hosting:** Vercel Hobby (web) + Supabase free tier.
**Repo:** monorepo with pnpm workspaces: `apps/web`, `apps/android` (Capacitor), `apps/mac` (Electron), `packages/core` (types, tool definitions, agent logic), `packages/voice` (wake word + clap detection, shared).

---

## 2. The voice agent

### 2.1 Session lifecycle
```
IDLE ──("Hey Jarvis" OR double clap)──▶ LISTENING ──(single clap OR 4s silence OR "that's all")──▶ THINKING
THINKING ──▶ PROPOSE ("Adding Chem lab report, due Thursday. Confirm?")
PROPOSE ──("yes" / ✓ / single clap)──▶ DO IT ──▶ IDLE
PROPOSE ──("no" / ✗ / correction)──▶ LISTENING
THINKING ──▶ CLARIFY (one question) ──▶ LISTENING
```
- **Wake cue:** short chime + glowing arc-reactor ring on screen. **Stop cue:** a different chime.
- **Fallbacks** (claps and wake words fail in loud rooms): Mac global hotkey (⌥Space), Android home-screen widget + quick-settings tile, push-to-talk button in the app.
- **Barge-in:** speaking while JARVIS talks interrupts it.

### 2.2 Clap detection
- On-device, raw mic stream, 16 kHz mono, 10–20 ms frames.
- A clap = sharp onset (energy jump above a rolling noise floor) + broadband spectrum (high spectral flatness) + decay within ~100 ms.
- **Double clap (wake):** two claps 150–600 ms apart, then ~500 ms of quiet (so applause or a third clap doesn't count).
- **Single clap (stop / confirm):** only active while LISTENING or PROPOSE. Wait 600 ms after a clap to rule out a double before acting.
- **Calibration screen:** clap 5 times → thresholds tuned to your room and mic; sensitivity slider.
- **School mode** (auto during school hours): clap-wake off, voice replies muted, text only.

### 2.3 Intent handling: confirm-first
The agent receives: the transcript or message, current date/time, today's schedule, open tasks, subjects, goals, and recent conversation. It responds by calling tools.

**Tools:** `create_task` · `update_task` · `complete_task` · `delete_task` · `schedule_block` · `move_block` · `create_event` · `log_habit` · `add_assignment` · `log_grade` · `add_opportunity` · `update_goal_progress` · `add_note` · `add_person` · `plan_day` · `plan_week` · `start_focus_session` · `set_reminder` · `query` · `ask_clarification`

**Rules**
- **Read-only requests** ("what's due this week?", "how's my SAT streak?") → answer immediately, no confirmation.
- **Anything that changes data** → JARVIS proposes it in one line and waits. Confirm by: saying "yes", tapping ✓ (chat, notification, widget), or a single clap. Batch proposals: "3 things: add Physics HW, move gym to 6pm, log reading. Confirm all?" with per-item ✓/✗.
- **Missing detail** → one clarifying question with a default ("Chemistry or Physics? I'll assume Chemistry.").
- Every change is undoable for 24 hours ("Jarvis, undo that").

### 2.4 Personality
Dry British wit, brief, calls you "sir" (toggleable). Two sentences max when speaking unless asked for more. Honest: if you're behind on a goal, it says so plainly.

---

## 3. Texting & fast capture (replaces WhatsApp)
The point of texting was removing friction during school. The in-app chat replaces it, backed by these capture surfaces:
- **Chat tab** in the app (Mac + phone), same agent + tools as voice, with ✓/✗ buttons on every proposal
- **Android:** home-screen widget (type or hold-to-talk), quick-settings tile, share-sheet target ("share to JARVIS" from any app), notification quick-reply
- **Mac:** global hotkey → floating quick-capture box (Spotlight-style)
- **Photo capture:** snap an assignment sheet, whiteboard or rubric → JARVIS extracts tasks/deadlines and proposes them
- **Offline:** messages queue locally and send when back online

---

## 4. Modules (each is a separate build phase)

### M1 · Command Center (home)
- Today: schedule timeline, top 3 priorities, due-soon list, habits checklist
- **IB 45 tracker:** predicted grade per subject + TOK/EE core points → projected total
- Goal progress rings for the Section 5 list
- "JARVIS says" card: one proactive insight per day
- Arc-reactor voice button. Dark HUD-style design.

### M2 · Planner & Schedule
- Day / week / term views; drag-to-time-block
- Fixed school timetable + extracurriculars
- `plan_day` / `plan_week`: JARVIS proposes time blocks around fixed commitments and deadlines; you confirm or tweak
- Deadline radar: anything due in 14 days or less gets broken into steps automatically (proposed, then confirmed)
- Google Calendar 2-way sync (later phase)

### M3 · Tasks
- Inbox → JARVIS suggests subject/goal/project tag, time estimate, priority
- Views: Today, Upcoming, By subject, By goal, Someday
- Subtasks, recurring tasks, natural-language dates

### M4 · Habits
- Daily/weekly habits with streaks and heatmaps
- Starter set: workout, SAT practice, coding, reading, sleep target, IB review
- Log by voice: "Jarvis, done with my workout"

### M5 · Academics (IB DP)
**Subjects**

| Subject | Level |
|---|---|
| English A | HL |
| Economics | HL |
| Chemistry | HL |
| Physics | SL |
| Math: Analysis & Approaches | SL |
| French B | SL |

**Core:** Extended Essay, Theory of Knowledge (essay + exhibition), CAS.
**Exam session:** [fill in, e.g. May 2027]

- Per subject: assignments, test dates, grades (IB 1–7 + school %), predicted grade, weak topics list
- **IA tracker** per subject (topic → research → draft → teacher feedback → final), including the Math AA exploration, Chemistry & Physics IAs, Economics commentaries, English IO, French individual oral
- **EE:** timeline, supervisor meetings, word count, reflections (RPPF)
- **TOK:** essay title choice → drafts; exhibition objects + prompt
- **CAS:** experiences log, reflections, learning outcomes checklist
- Homework capture: "Jarvis, Chem homework, questions 4 to 12 on equilibrium, due Tuesday"
- Shares subject/topic data with the future **IB Study App** (Goal 14)

### M6 · Goals
Each goal: why, target date, measurable milestones, linked tasks/habits, status. Seeded from Section 5.

### M7 · Opportunities (competitions, internships, hackathons, start-ups, talks)
- Pipeline board: *Found → Researching → Applying → Submitted → Interview → Result*
- Fields: org, type, deadline, link, requirements, contact, notes
- Deadline reminders; weekly "any new opportunities?" check-in

### M8 · Projects (coding & builds)
- The 5+ technical projects, the revenue website, the study app, the school hackathon/case comp, the website council
- Per project: stack, repo link, milestones, users/revenue metrics, demo link (portfolio-ready)

### M9 · People & mentors
- Lightweight CRM: Ravi (prospective mentor), teachers, EE supervisor, DECA advisor, contacts
- Last contacted, next follow-up, notes

### M10 · Reviews & journal
- Morning brief, evening check-in, Sunday weekly review with stats, voice journal entries

---

## 5. Goals → milestones (seed data; edit freely)

| # | Goal | Module | Starting milestones |
|---|---|---|---|
| 1 | **IB 45** | M5 | Predicted 7 in all six; A in TOK and EE; zero late IAs |
| 2 | SAT 1550+ | M4/M6 | Diagnostic → weekly practice tests → official test date |
| 3 | Work at a YC-backed start-up | M7 | List of 30 YC companies → 15 cold emails → 1 role |
| 4 | Proficient in Python/ML | M4/M8 | Course plan → 3 ML projects → a Kaggle entry |
| 5 | Build 5+ technical projects | M8 | Roughly one every 2 months, each shipped with a demo |
| 6 | Give a TED(x) talk | M7 | Find TEDx/TEDxYouth events → apply → write → deliver |
| 7 | Ask Ravi to be your mentor | M9 | Draft the ask → send → first meeting |
| 8 | Get fit | M4 | Training plan + weekly workout streak |
| 9 | Vibe-coded website with active users & revenue | M8 | Idea → MVP → first 10 users → first dollar |
| 10 | Land one tech/business internship | M7 | Pipeline of 20 → applications → offer |
| 11 | Win DECA Glass | M7 | Event choice → practice cases → Regionals → Provincials |
| 12 | School website initiative → school-wide council | M8/M9 | Proposal → admin approval → members → first project |
| 13 | Annual school hackathon + case comp → TDSB-wide | M8/M7 | Proposal → sponsors → first event → TDSB pitch |
| 14 | IB study app (AI teaches you, quizzes you, voice) | M8 | Could be built inside JARVIS as a later module |
| 15 | Life planner for Mac + phone | — | **This project** |
| 16 | 1st place at a large hackathon | M7/M8 | Pick 3 hackathons → team → win |

---

## 6. Data model (first pass)

`profiles` · `subjects` (name, level, teacher, predicted_grade) · `assignments` (subject_id, kind: hw/test/IA/EE/TOK/CAS/oral, due_at, status, grade) · `tasks` (title, due_at, est_minutes, priority, status, goal_id?, subject_id?, project_id?) · `time_blocks` (start, end, task_id?, source) · `events` · `habits` / `habit_logs` · `goals` / `milestones` · `opportunities` (type, org, deadline, stage, url) · `projects` (metrics jsonb) · `people` · `notes` · `chat_messages` (role, content, proposal jsonb, status) · `pending_actions` (tool, args, status: proposed/confirmed/rejected/undone) · `action_log` (for undo) · `agent_memory` (durable facts JARVIS learns about you)

Every table has `user_id` + row-level security. Single user, but done properly.

---

## 7. Proactive behaviour
- **Morning brief** (time set in settings): schedule, top 3, what's due, one habit nudge
- **Evening check-in:** what got done, what moves to tomorrow (proposed, then confirmed)
- **Sunday:** weekly review + proposed plan for next week
- Deadline alerts at 7 / 3 / 1 days
- Stale-goal nudge ("No progress on X in 14 days"), max one per day
- Quiet hours + school mode: notifications only, no voice

---

## 8. Cost (hard limit: under $10/month)
- Vercel Hobby + Supabase free tier: $0
- STT/TTS: on-device/system voices: $0
- Claude API: the only real cost. Cheapest model for routine commands, short context (send only relevant data, not the whole database), prompt caching for the system prompt, stronger model only for weekly planning.
- **Spend guard:** log tokens and estimated cost per call in a `usage` table; show this month's spend in Settings; at 80% of the cap, switch everything to the cheapest model; at 100%, JARVIS goes text-only with rule-based capture until next month.

---

## 9. Non-negotiables
- **Privacy:** wake word and clap detection on-device; audio only processed after wake; school mode in class. No audio stored.
- **Secrets** only in server-side env vars, never shipped to the client or committed.
- **Offline capture** with sync.
- **Agent test suite:** 50+ sample utterances (in `packages/core/evals`) with expected tool calls; run before each release.
- **Beginner-friendly repo:** README with setup steps, `.env.example`, one command to run everything locally.

---

## 10. Build phases
1. **Foundation:** monorepo, Supabase project + schema + RLS, auth (just you), Next.js shell, PWA, HUD design system, deploy to Vercel
2. **Tasks + Planner** (M3, M2) + Command Center skeleton (M1)
3. **Agent core in chat:** Claude tool use, propose → confirm → execute → undo, spend guard
4. **Fast capture:** quick-add, photo capture, offline queue
5. **Academics/IB** (M5) + **Habits** (M4), IB 45 tracker on the dashboard
6. **Voice in the web app:** push-to-talk → TTS replies → "hey jarvis" wake word → clap detection + calibration
7. **Android app:** Capacitor build, foreground-service listening, widget, quick tile, share target, notifications. **Starts with a feasibility spike.**
8. **Mac helper:** Electron menu-bar app, global hotkey, quick-capture box, always-on listening
9. **Goals, Opportunities, Projects, People** (M6–M9)
10. **Proactive layer + reviews** (M10, §7), Google Calendar sync
11. Polish
