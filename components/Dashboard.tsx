"use client";
import { useEffect, useState } from "react";
import CalendarCard from "./CalendarCard";
import TodoCard from "./TodoCard";
import HabitCard from "./HabitCard";
import VaultCard from "./VaultCard";
import FoldersCard from "./FoldersCard";
import Jarvis from "./Jarvis";
import { Icon, IconName } from "./icons";
import { dayKey, useStoredState } from "@/lib/useStoredState";
import { CalEvent, Folder, Habit, Todo } from "@/lib/types";
import { SEED_FOLDERS, SEED_TODOS, seedEvents, seedHabits } from "@/lib/seed";

type TabId = "home" | "calendar" | "tasks" | "habits" | "vault" | "folders";
const TABS: { id: TabId; label: string; icon: IconName; title: string }[] = [
  { id: "home", label: "Home", icon: "home", title: "Command center" },
  { id: "calendar", label: "Calendar", icon: "calendar", title: "Calendar" },
  { id: "tasks", label: "To-do", icon: "tasks", title: "To-do list" },
  { id: "habits", label: "Habits", icon: "habits", title: "Habit tracker" },
  { id: "vault", label: "Vault", icon: "vault", title: "Private vault" },
  { id: "folders", label: "Folders", icon: "folders", title: "Active folders" },
];

function greeting(h: number) {
  if (h < 5) return "Up late";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const fmtTime = (t: string) => {
  if (!t) return "ALL DAY";
  const [h, m] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
};

export default function Dashboard() {
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<TabId>("home");
  const [now, setNow] = useState(new Date());
  const [vaultSet, setVaultSet] = useState(false);
  const [todos, setTodos] = useStoredState<Todo[]>("jarvis.todos.v2", SEED_TODOS);
  const [events, setEvents] = useStoredState<CalEvent[]>("jarvis.events.v2", seedEvents());
  const [habits, setHabits] = useStoredState<Habit[]>("jarvis.habits.v2", seedHabits());
  const [folders, setFolders] = useStoredState<Folder[]>("jarvis.folders.v3", SEED_FOLDERS);

  useEffect(() => {
    setMounted(true);
    setVaultSet(!!localStorage.getItem("jarvis.vault"));
    const fromHash = () => {
      const h = window.location.hash.slice(1) as TabId;
      if (TABS.some((t) => t.id === h)) setTab(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => { window.removeEventListener("hashchange", fromHash); clearInterval(t); };
  }, []);

  const go = (id: TabId) => { window.location.hash = id; setTab(id); window.scrollTo({ top: 0 }); };
  const today = dayKey(now);
  const openTodos = todos.filter((t) => !t.done);
  const todayEvents = events.filter((e) => e.date === today).sort((a, b) => a.time.localeCompare(b.time));
  const habitsDone = habits.filter((h) => h.log.includes(today)).length;
  const activeFolders = folders.filter((f) => f.status !== "Done");
  const current = TABS.find((t) => t.id === tab)!;
  const counts: Partial<Record<TabId, number>> = { tasks: openTodos.length, calendar: todayEvents.length, folders: activeFolders.length };

  if (!mounted) return <div className="app" />;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><span /></div>
          <div>
            <div className="brand-name display">J.A.R.V.I.S</div>
            <div className="brand-sub mono">CENTRAL PLANNER</div>
          </div>
        </div>
        <div className="side-label mono">NAVIGATION</div>
        <nav className="side-nav">
          {TABS.map((t) => (
            <button key={t.id} className={`side-link ${tab === t.id ? "active" : ""}`} onClick={() => go(t.id)}>
              <Icon name={t.icon} /> {t.label}
              {counts[t.id] ? <span className="count mono">{counts[t.id]}</span> : null}
            </button>
          ))}
        </nav>
        <div className="side-foot mono">
          <div className="sys-row"><span>SYSTEM</span><span className="ok">ONLINE</span></div>
          <div className="sys-row"><span>VAULT</span><span className={vaultSet ? "ok" : "warn-t"}>{vaultSet ? "ENCRYPTED" : "NOT SET"}</span></div>
          <div className="sys-row"><span>VOICE</span><span style={{ color: "var(--purple)" }}>STANDBY</span></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <div className="crumb mono">J.A.R.V.I.S // {current.label.toUpperCase()}</div>
            <h1 className="page-title display">{current.title}</h1>
          </div>
          <div className="top-right">
            <span className="chip mono"><span className="dot" /> SECURE SESSION</span>
            <span className="chip mono">{now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · {now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>
            <button className="mic-btn" aria-label="Voice control (coming soon)" title="Voice control coming soon"><Icon name="mic" /></button>
          </div>
        </header>

        <div className="view" key={tab}>
          {tab === "home" && (
            <div className="grid">
              <section className="card hero">
                <div>
                  <div className="eyebrow">{now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }).toUpperCase()}</div>
                  <h1 className="display">{greeting(now.getHours())}.<br /><span className="accent">All systems ready.</span></h1>
                  <p className="lead">
                    You have {openTodos.length} open tasks, {todayEvents.length} events today and {habits.length - habitsDone} habits left to log.
                    Voice control is coming soon.
                  </p>
                  <div className="hero-actions">
                    <button className="pill-btn solid" onClick={() => go("tasks")}>Open to-do list</button>
                    <button className="ghost-btn" style={{ padding: "0.65rem 1.1rem" }} onClick={() => go("calendar")}>View calendar</button>
                  </div>
                </div>
                <Jarvis />
              </section>

              <div className="card stat c-3"><div className="stat-label">OPEN TASKS</div><div className="stat-num display t-blue">{openTodos.length}</div><div className="stat-sub">{todos.length - openTodos.length} completed</div></div>
              <div className="card stat c-3"><div className="stat-label">HABITS TODAY</div><div className="stat-num display t-green">{habitsDone}/{habits.length}</div><div className="stat-sub">{pct(habitsDone, habits.length)}% logged</div></div>
              <div className="card stat c-3"><div className="stat-label">EVENTS TODAY</div><div className="stat-num display t-purple">{todayEvents.length}</div><div className="stat-sub">{todayEvents[0] ? `Next: ${todayEvents[0].title}` : "Clear schedule"}</div></div>
              <div className="card stat c-3"><div className="stat-label">VAULT</div><div className={`stat-num display ${vaultSet ? "t-green" : "t-red"}`}>{vaultSet ? "LOCKED" : "NOT SET"}</div><div className="stat-sub">AES-256 encryption</div></div>

              <section className="card c-4">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--purple)" }} />Today</div><button className="link-btn" onClick={() => go("calendar")}>Calendar →</button></div>
                <ul className="mini-list">
                  {todayEvents.length === 0 && <li className="empty">Nothing scheduled.</li>}
                  {todayEvents.map((e) => (
                    <li className="mini-row" key={e.id}><span className="dot" style={{ background: e.color, boxShadow: `0 0 8px ${e.color}` }} />{e.title}<span className="meta">{fmtTime(e.time)}</span></li>
                  ))}
                </ul>
              </section>

              <section className="card c-4">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--blue-bright)" }} />Priority tasks</div><button className="link-btn" onClick={() => go("tasks")}>All →</button></div>
                <ul className="mini-list">
                  {openTodos.length === 0 && <li className="empty">All clear.</li>}
                  {openTodos.slice(0, 4).map((t) => (
                    <li className="mini-row" key={t.id}>
                      <button className="check" aria-label="Complete" onClick={() => setTodos((all) => all.map((x) => (x.id === t.id ? { ...x, done: true } : x)))} />
                      {t.text}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="card c-4">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--green)" }} />Habits today</div><button className="link-btn" onClick={() => go("habits")}>Tracker →</button></div>
                <ul className="mini-list">
                  {habits.map((h) => {
                    const on = h.log.includes(today);
                    return (
                      <li className="mini-row" key={h.id}>
                        <button className={`check ${on ? "on" : ""}`} aria-label={`Log ${h.name}`}
                          onClick={() => setHabits((all) => all.map((x) => x.id !== h.id ? x : { ...x, log: on ? x.log.filter((d) => d !== today) : [...x.log, today] }))}>{on && "✓"}</button>
                        {h.name}
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="card c-7">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--red)" }} />Active folders</div><button className="link-btn" onClick={() => go("folders")}>Folders →</button></div>
                <ul className="mini-list">
                  {activeFolders.slice(0, 4).map((f) => {
                    const p = pct(f.items.filter((i) => i.done).length, f.items.length);
                    return (
                      <li className="mini-row" key={f.id} style={{ flexWrap: "wrap" }}>
                        <span className="dot" style={{ background: f.color, boxShadow: `0 0 8px ${f.color}` }} />{f.name}
                        <span className="meta">{p}%</span>
                        <div className="progress" style={{ width: "100%" }}><div style={{ width: `${p}%` }} /></div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="card c-5">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--blue-bright)" }} />System log</div><span className="card-tag">LIVE</span></div>
                <div className="log">
                  <div><span className="ts">{fmtTime(`${now.getHours()}:${now.getMinutes()}`)}</span><span className="ok">●</span> Session verified</div>
                  <div><span className="ts">--:--</span><span style={{ color: "var(--blue-bright)" }}>●</span> {events.length} events synced to calendar</div>
                  <div><span className="ts">--:--</span><span style={{ color: "var(--purple)" }}>●</span> Voice module on standby</div>
                  <div><span className="ts">--:--</span><span className={vaultSet ? "ok" : "warn-t"}>●</span> Vault {vaultSet ? "encrypted and locked" : "awaiting master password"}</div>
                  <div><span className="ts">--:--</span><span className="ok">●</span> {habitsDone} of {habits.length} habits logged today</div>
                </div>
              </section>
            </div>
          )}

          {tab === "calendar" && (
            <div className="grid">
              <div className="c-8"><CalendarCard events={events} setEvents={setEvents} /></div>
              <section className="card c-4">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--purple)" }} />Next 7 days</div></div>
                <ul className="mini-list">
                  {events.filter((e) => e.date >= today && e.date <= dayKey(new Date(now.getTime() + 7 * 864e5)))
                    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
                    .map((e) => (
                      <li className="mini-row" key={e.id}>
                        <span className="dot" style={{ background: e.color, boxShadow: `0 0 8px ${e.color}` }} />{e.title}
                        <span className="meta">{new Date(e.date + "T00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric" })} · {fmtTime(e.time)}</span>
                      </li>
                    ))}
                </ul>
              </section>
            </div>
          )}

          {tab === "tasks" && (
            <div className="grid">
              <div className="c-8"><TodoCard todos={todos} setTodos={setTodos} /></div>
              <section className="card c-4">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--green)" }} />Progress</div></div>
                <ProgressRing value={pct(todos.length - openTodos.length, todos.length)} />
                <div className="spec"><span>Open</span><span className="t-blue">{openTodos.length}</span></div>
                <div className="spec"><span>Completed</span><span className="t-green">{todos.length - openTodos.length}</span></div>
                <div className="spec"><span>Total</span><span>{todos.length}</span></div>
              </section>
            </div>
          )}

          {tab === "habits" && (
            <div className="grid">
              <div className="c-8"><HabitCard habits={habits} setHabits={setHabits} /></div>
              <section className="card c-4">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--green)" }} />This week</div><span className="card-tag">COMPLETION</span></div>
                <WeekBars habits={habits} />
                <div className="spec" style={{ marginTop: "0.8rem" }}><span>Logged today</span><span className="t-green">{habitsDone}/{habits.length}</span></div>
                <div className="spec"><span>Best habit</span><span>{[...habits].sort((a, b) => b.log.length - a.log.length)[0]?.name ?? "—"}</span></div>
              </section>
            </div>
          )}

          {tab === "vault" && (
            <div className="grid">
              <div className="c-7"><VaultCard onStatus={setVaultSet} /></div>
              <section className="card c-5">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--purple)" }} />Security</div><span className="card-tag ok">PROTECTED</span></div>
                <div className="spec"><span>Encryption</span><span>AES-256-GCM</span></div>
                <div className="spec"><span>Key derivation</span><span>PBKDF2 · 310,000 rounds</span></div>
                <div className="spec"><span>Password stored</span><span className="t-red">NEVER</span></div>
                <div className="spec"><span>Auto-lock</span><span>5 MIN IDLE</span></div>
                <div className="spec"><span>Location</span><span>THIS DEVICE</span></div>
                <p className="vault-note" style={{ marginTop: "1rem" }}>Your master password unlocks the vault on this device. It can&apos;t be recovered, so store it somewhere safe.</p>
              </section>
            </div>
          )}

          {tab === "folders" && <FoldersCard folders={folders} setFolders={setFolders} />}
        </div>
      </main>

      <nav className="bottom-nav">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => go(t.id)}>
            <Icon name={t.icon} size={20} />{t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function ProgressRing({ value }: { value: number }) {
  const r = 58, c = 2 * Math.PI * r;
  return (
    <div className="ring-wrap">
      <svg width="150" height="150" viewBox="0 0 150 150">
        <circle cx="75" cy="75" r={r} fill="none" stroke="rgba(61,162,255,0.12)" strokeWidth="10" />
        <circle cx="75" cy="75" r={r} fill="none" stroke="#22f08a" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} transform="rotate(-90 75 75)"
          style={{ filter: "drop-shadow(0 0 6px rgba(34,240,138,0.6))", transition: "stroke-dashoffset 0.6s" }} />
      </svg>
      <div className="ring-center"><div className="ring-num display">{value}%</div><div className="stat-label">DONE</div></div>
    </div>
  );
}

function WeekBars({ habits }: { habits: Habit[] }) {
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  return (
    <div className="bars">
      {week.map((d, i) => {
        const k = dayKey(d);
        const p = pct(habits.filter((h) => h.log.includes(k)).length, habits.length);
        return (
          <div className="col" key={k}>
            <div className={`bar ${i === 6 ? "today" : ""}`} style={{ height: `${Math.max(p, 3)}%` }} />
            <span className="lbl">{d.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
          </div>
        );
      })}
    </div>
  );
}
