"use client";
import { useEffect, useState } from "react";
import CalendarCard from "./CalendarCard";
import DayBreakdown from "./DayBreakdown";
import TodoCard, { SCOPES } from "./TodoCard";
import HabitCard, { streak } from "./HabitCard";
import VaultCard from "./VaultCard";
import FoldersView, { FolderPage } from "./FoldersView";
import ProjectsView from "./ProjectsView";
import AppointmentsView, { countdown } from "./AppointmentsView";
import { apptKinds, kindColor as kindColorOf } from "@/lib/options";
import Jarvis from "./Jarvis";
import TouchIdRow from "./TouchIdRow";
import BackupRow from "./BackupRow";
import SearchPalette from "./SearchPalette";
import Reminders from "./Reminders";
import JarvisConsole from "./JarvisConsole";
import { jarvis, useJarvis } from "@/lib/jarvisStore";
import { Icon, IconName } from "./icons";
import { dayKey } from "@/lib/useStoredState";
import { useCloudTable, useSyncState } from "@/lib/useCloudTable";
import { supabase } from "@/lib/supabase";
import { Appointment, CalEvent, CustomOption, Folder, Habit, Project, Todo, dueItems, dueLabel, eventsOn } from "@/lib/types";

type TabId = "home" | "calendar" | "appointments" | "tasks" | "habits" | "projects" | "folders" | "vault";
type Tab = { id: TabId; label: string; icon: IconName; title: string; color: string };
const TABS: Tab[] = [
  { id: "home", label: "Home", icon: "home", title: "Command center", color: "#3da2ff" },
  { id: "calendar", label: "Calendar", icon: "calendar", title: "Calendar", color: "#3da2ff" },
  { id: "appointments", label: "Appointments", icon: "appointments", title: "Appointments", color: "#ff3d5e" },
  { id: "tasks", label: "To-do", icon: "tasks", title: "To-do list", color: "#22f08a" },
  { id: "habits", label: "Habits", icon: "habits", title: "Habit tracker", color: "#3da2ff" },
  { id: "projects", label: "Projects", icon: "projects", title: "Projects", color: "#9b6bff" },
  { id: "folders", label: "Folders", icon: "folders", title: "Folders", color: "#ff3d5e" },
  { id: "vault", label: "Vault", icon: "vault", title: "Private vault", color: "#9b6bff" },
];
// Small blocks that drift up behind the page (fixed layout so it never jumps).
const AMBIENT = Array.from({ length: 16 }, (_, i) => ({
  x: (i * 61) % 100, s: 5 + ((i * 7) % 9), d: 18 + ((i * 11) % 16), w: -((i * 13) % 30),
  c: ["#3da2ff", "#9b6bff", "#22f08a", "#ff3d5e"][i % 4],
}));
const MOBILE_MAIN: TabId[] = ["home", "calendar", "tasks", "habits"];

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
  const [folderId, setFolderId] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [now, setNow] = useState(new Date());
  const [vaultSet, setVaultSet] = useState(false);
  const [selectedDay, setSelectedDay] = useState(dayKey(new Date()));
  const [todos, setTodos, l1] = useCloudTable<Todo>("todos");
  const [events, setEvents, l2] = useCloudTable<CalEvent>("events");
  const [habits, setHabits, l3] = useCloudTable<Habit>("habits");
  const [folders, setFolders, l4] = useCloudTable<Folder>("folders");
  const [projects, setProjects, l5] = useCloudTable<Project>("projects");
  const [appointments, setAppointments, l6] = useCloudTable<Appointment>("appointments");
  const [options, setOptions, l7] = useCloudTable<CustomOption>("options");
  const ready = l1 && l2 && l3 && l4 && l5 && l6 && l7;
  const kinds = apptKinds(options);
  const kindColor = (k: string) => kindColorOf(kinds, k);
  const sync = useSyncState();
  const voice = useJarvis();

  useEffect(() => {
    setMounted(true);
    supabase.from("vault").select("user_id").maybeSingle().then(({ data }) => setVaultSet(!!data));
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if (h.startsWith("folder/")) { setTab("folders"); setFolderId(decodeURIComponent(h.slice(7))); return; }
      setFolderId(null);
      setTab(TABS.some((t) => t.id === h) ? (h as TabId) : "home");
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    // Background colour drifts as you scroll.
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty("--scroll", String(max > 0 ? Math.min(1, window.scrollY / max) : 0));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => { window.removeEventListener("hashchange", fromHash); window.removeEventListener("scroll", onScroll); clearInterval(t); };
  }, []);
  useEffect(() => { window.dispatchEvent(new Event("scroll")); }, [tab]);

  // Repeating daily tasks: remember the day they were ticked, and untick them on a new day.
  const todayKey = dayKey(now);
  useEffect(() => {
    if (!ready) return;
    const needs = todos.some((t) => (t.done && !t.doneOn) || (!t.done && t.doneOn) || (t.repeats && t.done && t.doneOn && t.doneOn < todayKey));
    if (!needs) return;
    setTodos((all) => all.map((t) => {
      if (t.repeats && t.done && t.doneOn && t.doneOn < todayKey) return { ...t, done: false, doneOn: undefined };
      if (t.done && !t.doneOn) return { ...t, doneOn: todayKey };
      if (!t.done && t.doneOn) return { ...t, doneOn: undefined };
      return t;
    }));
  }, [todos, ready, todayKey, setTodos]);

  const go = (target: string) => {
    if (window.location.hash !== `#${target}`) window.location.hash = target;
    if (target.startsWith("folder/")) { setTab("folders"); setFolderId(target.slice(7)); }
    else { setTab(target as TabId); setFolderId(null); }
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openFolder = (id: string) => go(`folder/${id}`);
  const today = dayKey(now);
  const daily = todos.filter((t) => t.scope === "daily");
  const dailyDone = daily.filter((t) => t.done).length;
  const openTodos = todos.filter((t) => !t.done);
  const todayEvents = eventsOn(events, today).sort((a, b) => a.time.localeCompare(b.time));
  const habitsDone = habits.filter((h) => h.log.includes(today)).length;
  const bestStreak = Math.max(0, ...habits.map((h) => streak(h.log)));
  const activeFolders = folders.filter((f) => f.status !== "Done");
  const upcomingAppts = appointments.filter((a) => a.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const todayAppts = upcomingAppts.filter((a) => a.date === today);
  const latestProject = [...projects].sort((a, b) => b.addedAt.localeCompare(a.addedAt))[0];
  const due = dueItems(todos, folders);
  const openDue = due.filter((d) => !d.done);
  const dueToday = openDue.filter((d) => d.due <= today);
  const openFolderObj = folderId ? folders.find((f) => f.id === folderId) : undefined;
  const current = TABS.find((t) => t.id === tab)!;
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const briefParts = [
    `${plural(daily.length - dailyDone, "daily task")} left`,
    `${plural(todayEvents.length, "event")} and ${plural(todayAppts.length, "appointment")} today`,
    `${plural(habits.length - habitsDone, "habit")} to log`,
    ...(dueToday.length ? [`${plural(dueToday.length, "thing")} due`] : []),
  ];
  const brief = briefParts.slice(0, -1).join(", ") + ", and " + briefParts[briefParts.length - 1];
  const counts: Partial<Record<TabId, number>> = {
    tasks: openTodos.length, calendar: todayEvents.length, folders: activeFolders.length,
    appointments: upcomingAppts.length, projects: projects.length,
  };

  // Big tiles on the home page, one per section.
  const tiles: { id: TabId; big: string; sub: string; bar?: number }[] = [
    { id: "calendar", big: `${todayEvents.length}`, sub: todayEvents[0] ? `events today · next: ${todayEvents[0].title}` : "events today" },
    { id: "appointments", big: `${upcomingAppts.length}`, sub: upcomingAppts[0] ? `upcoming · ${upcomingAppts[0].title} ${countdown(upcomingAppts[0], now)}` : "upcoming" },
    { id: "tasks", big: `${dailyDone}/${daily.length}`, sub: openDue.length ? `daily tasks done · ${dueToday.length} due now, ${openDue.length} deadlines` : "daily tasks done", bar: pct(dailyDone, daily.length) },
    { id: "habits", big: `${habitsDone}/${habits.length}`, sub: `logged today · best streak ${bestStreak}d`, bar: pct(habitsDone, habits.length) },
    { id: "projects", big: `${projects.length}`, sub: latestProject ? `saved · latest: ${latestProject.name}` : "saved" },
    { id: "folders", big: `${activeFolders.length}`, sub: `active folders · ${folders.reduce((n, f) => n + f.items.filter((i) => !i.done).length, 0)} open tasks` },
    { id: "vault", big: vaultSet ? "LOCKED" : "SET UP", sub: vaultSet ? "encrypted, saved to the cloud" : "create your master password" },
  ];

  if (!mounted || !ready) return <BootScreen />;

  return (
    <div className="app">
      <div className="scroll-glow" aria-hidden />
      <div className="scroll-meter" aria-hidden />
      <div className="ambient" aria-hidden>
        {AMBIENT.map((b, i) => <i key={i} style={{ left: `${b.x}%`, ["--s" as string]: `${b.s}px`, ["--d" as string]: `${b.d}s`, ["--w" as string]: `${b.w}s`, ["--c" as string]: b.c }} />)}
      </div>

      <aside className="sidebar">
        <button className="brand" onClick={() => go("home")}>
          <div className="brand-mark"><span /></div>
          <div style={{ textAlign: "left" }}>
            <div className="brand-name display">J.A.R.V.I.S</div>
            <div className="brand-sub mono">CENTRAL PLANNER</div>
          </div>
        </button>
        <div className="side-label mono">NAVIGATION</div>
        <nav className="side-nav">
          {TABS.map((t) => (
            <button key={t.id} className={`side-link ${tab === t.id ? "active" : ""}`} style={{ ["--c" as string]: t.color }} onClick={() => go(t.id)}>
              <Icon name={t.icon} /> {t.label}
              {counts[t.id] ? <span className="count mono">{counts[t.id]}</span> : null}
            </button>
          ))}
        </nav>
        <div className="side-foot mono">
          <div className="sys-row"><span>CLOUD</span><span className={sync === "error" ? "warn-t" : "ok"}>{sync === "error" ? "ERROR" : "ONLINE"}</span></div>
          <div className="sys-row"><span>VAULT</span><span className={vaultSet ? "ok" : "warn-t"}>{vaultSet ? "ENCRYPTED" : "NOT SET"}</span></div>
          <div className="sys-row"><span>VOICE</span><span style={{ color: voice.open && voice.status !== "idle" ? "var(--green)" : "var(--purple)" }}>{voice.open && voice.status !== "idle" ? voice.status.toUpperCase() : "READY · ⌘J"}</span></div>
          <TouchIdRow />
          <BackupRow />
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <div className="crumb mono">J.A.R.V.I.S // {current.label.toUpperCase()}{openFolderObj ? " // FOLDER" : ""}</div>
            <h1 className="page-title display grad-text">{openFolderObj ? openFolderObj.name || "Folder" : current.title}</h1>
          </div>
          <div className="top-right">
            <button className="chip mono search-chip" onClick={() => setSearchOpen(true)} title="Search everything (⌘K)">⌕ SEARCH <kbd>⌘K</kbd></button>
            <span className={`chip mono sync-${sync}`} title="Cloud save status"><span className="dot" /> {sync === "saving" ? "SAVING…" : sync === "error" ? "SAVE FAILED" : "SYNCED"}</span>
            <span className="chip mono">{now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · {now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>
            <Reminders events={events} appointments={appointments} />
            <button className={`mic-btn ${voice.open && voice.status === "listening" ? "on" : ""}`} aria-label="Talk to J.A.R.V.I.S" title="Talk to J.A.R.V.I.S (⌘J)" onClick={() => jarvis.summon()}><Icon name="mic" /></button>
            <button className="ghost-btn signout-btn" onClick={() => supabase.auth.signOut()} title="Sign out">Sign out</button>
          </div>
        </header>

        <div className="view" key={tab + (folderId ?? "")}>
          {tab === "home" && (
            <div className="grid">
              <section className="card hero">
                <div>
                  <div className="eyebrow">{now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }).toUpperCase()}</div>
                  <h1 className="display">{greeting(now.getHours())}.<br /><span className="accent grad-text">All systems ready.</span></h1>
                  <p className="lead">{brief}. Click the emblem or press ⌘J to talk to me.</p>
                  <div className="hero-actions">
                    <button className="pill-btn solid" onClick={() => go("tasks")}>Today&apos;s tasks</button>
                    <button className="ghost-btn lg" onClick={() => go("calendar")}>Day breakdown</button>
                  </div>
                </div>
                <Jarvis />
              </section>

              <div className="tiles c-12">
                {tiles.map((t, i) => {
                  const meta = TABS.find((x) => x.id === t.id)!;
                  return (
                    <button key={t.id} className="tile" style={{ ["--c" as string]: meta.color, animationDelay: `${i * 60}ms` }} onClick={() => go(t.id)}>
                      <span className="tile-glow" />
                      <span className="tile-top">
                        <span className="tile-icon"><Icon name={meta.icon} size={22} /></span>
                        <span className="tile-arrow"><Icon name="arrow" size={16} /></span>
                      </span>
                      <span className="tile-label mono">{meta.label.toUpperCase()}</span>
                      <span className="tile-big display">{t.big}</span>
                      <span className="tile-sub">{t.sub}</span>
                      {t.bar !== undefined && <span className="progress"><span style={{ width: `${t.bar}%` }} /></span>}
                    </button>
                  );
                })}
              </div>

              <section className="card c-4">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--purple)" }} />Today</div><button className="link-btn" onClick={() => go("calendar")}>Breakdown →</button></div>
                <ul className="mini-list">
                  {todayEvents.length === 0 && todayAppts.length === 0 && dueToday.length === 0 && <li className="empty">Nothing scheduled.</li>}
                  {[...todayEvents.map((e) => ({ id: e.id, t: e.time, title: e.title, c: e.color })),
                    ...todayAppts.map((a) => ({ id: a.id, t: a.time, title: a.title, c: kindColor(a.kind) }))]
                    .sort((a, b) => a.t.localeCompare(b.t))
                    .map((e) => (
                      <li className="mini-row" key={e.id}><span className="dot" style={{ background: e.c, boxShadow: `0 0 8px ${e.c}` }} />{e.title}<span className="meta">{fmtTime(e.t)}</span></li>
                    ))}
                  {dueToday.map((d) => (
                    <li className="mini-row" key={"due" + d.id}><span className="dot" style={{ background: "#ffb547", boxShadow: "0 0 8px #ffb547" }} />{d.text}<span className={`meta ${d.due < today ? "t-red" : "t-amber"}`}>{dueLabel(d.due, today).toUpperCase()}</span></li>
                  ))}
                </ul>
              </section>

              <section className="card c-4">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--green)" }} />Daily tasks</div><button className="link-btn" onClick={() => go("tasks")}>All →</button></div>
                <ul className="mini-list">
                  {daily.length === 0 && <li className="empty">No daily tasks.</li>}
                  {daily.slice(0, 5).map((t) => (
                    <li className={`mini-row ${t.done ? "struck" : ""}`} key={t.id}>
                      <button className={`check ${t.done ? "on" : ""}`} aria-label="Toggle" onClick={() => setTodos((all) => all.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}>{t.done && "✓"}</button>
                      {t.text}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="card c-4">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--blue-bright)" }} />Habits today</div><button className="link-btn" onClick={() => go("habits")}>Tracker →</button></div>
                <ul className="mini-list">
                  {habits.map((h) => {
                    const on = h.log.includes(today);
                    return (
                      <li className="mini-row" key={h.id}>
                        <button className={`check ${on ? "on" : ""}`} aria-label={`Log ${h.name}`}
                          onClick={() => setHabits((all) => all.map((x) => x.id !== h.id ? x : { ...x, log: on ? x.log.filter((d) => d !== today) : [...x.log, today] }))}>{on && "✓"}</button>
                        {h.name}<span className="meta">{streak(h.log)}D</span>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="card c-12">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--blue-bright)" }} />System log</div><span className="card-tag">LIVE</span></div>
                <div className="log">
                  <div><span className="ts">{fmtTime(`${now.getHours()}:${now.getMinutes()}`)}</span><span className="ok">●</span> Signed in · cloud sync active</div>
                  <div><span className="ts">--:--</span><span style={{ color: "var(--blue-bright)" }}>●</span> {events.length} events and {appointments.length} appointments synced to calendar</div>
                  <div><span className="ts">--:--</span><span style={{ color: "var(--purple)" }}>●</span> {projects.length} projects indexed · voice module online</div>
                  <div><span className="ts">--:--</span><span className={vaultSet ? "ok" : "warn-t"}>●</span> Vault {vaultSet ? "encrypted and locked" : "awaiting master password"}</div>
                </div>
              </section>
            </div>
          )}

          {tab === "calendar" && (
            <div className="grid">
              <div className="c-8"><CalendarCard events={events} setEvents={setEvents} appointments={appointments} selected={selectedDay} setSelected={setSelectedDay} due={due} kindColor={kindColor} /></div>
              <section className="card c-4">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--purple)" }} />Next 7 days</div></div>
                <ul className="mini-list">
                  {[...Array.from({ length: 8 }, (_, i) => dayKey(new Date(now.getTime() + i * 864e5))).flatMap((k) => eventsOn(events, k)).map((e) => ({ id: e.id + e.date, date: e.date, time: e.time, title: e.title, c: e.color })),
                    ...appointments.map((a) => ({ id: a.id, date: a.date, time: a.time, title: a.title, c: kindColor(a.kind) })),
                    ...openDue.map((d) => ({ id: "due" + d.id, date: d.due, time: "", title: `Due: ${d.text}`, c: "#ffb547" }))]
                    .filter((e) => e.date >= today && e.date <= dayKey(new Date(now.getTime() + 7 * 864e5)))
                    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
                    .map((e) => (
                      <li key={e.id}>
                        <button className="mini-row clickable" onClick={() => setSelectedDay(e.date)}>
                          <span className="dot" style={{ background: e.c, boxShadow: `0 0 8px ${e.c}` }} />{e.title}
                          <span className="meta">{new Date(e.date + "T00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric" })} · {fmtTime(e.time)}</span>
                        </button>
                      </li>
                    ))}
                </ul>
              </section>
              <div className="c-12">
                <DayBreakdown date={selectedDay} setDate={setSelectedDay} events={events} appointments={appointments} todos={todos} habits={habits} setHabits={setHabits}
                  folders={folders} setTodos={setTodos} setFolders={setFolders} kindColor={kindColor} openFolder={openFolder} />
              </div>
            </div>
          )}

          {tab === "appointments" && <AppointmentsView appointments={appointments} setAppointments={setAppointments} options={options} setOptions={setOptions} />}

          {tab === "tasks" && (
            <div className="grid">
              <div className="c-8"><TodoCard todos={todos} setTodos={setTodos} folders={folders} setFolders={setFolders} openFolder={openFolder} /></div>
              <section className="card c-4">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--green)" }} />Overview</div></div>
                {SCOPES.map((s) => {
                  const list = todos.filter((t) => t.scope === s.id);
                  return (
                    <div className="scope-row" key={s.id} style={{ ["--c" as string]: s.color }}>
                      <span className="scope-name">{s.label}<span className="folder-meta"> · {s.hint}</span></span>
                      <span className="mono">{list.filter((t) => !t.done).length} open</span>
                    </div>
                  );
                })}
                <div className="scope-row" style={{ ["--c" as string]: "#ffb547" }}>
                  <span className="scope-name">Deadlines<span className="folder-meta"> · Due dates</span></span>
                  <span className="mono">{openDue.length} open{openDue.some((d) => d.due < today) ? ` · ${openDue.filter((d) => d.due < today).length} late` : ""}</span>
                </div>
                <div className="spec" style={{ marginTop: "0.6rem" }}><span>Completed overall</span><span className="t-green">{todos.length - openTodos.length}</span></div>
                <div className="spec"><span>Total tasks</span><span>{todos.length}</span></div>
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
                <div className="spec"><span>Best current streak</span><span>{bestStreak} days</span></div>
              </section>
            </div>
          )}

          {tab === "projects" && <ProjectsView projects={projects} setProjects={setProjects} options={options} setOptions={setOptions} />}

          {tab === "vault" && (
            <div className="grid">
              <div className="c-7"><VaultCard onStatus={setVaultSet} /></div>
              <section className="card c-5">
                <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--purple)" }} />Security</div><span className="card-tag ok">PROTECTED</span></div>
                <div className="spec"><span>Encryption</span><span>AES-256-GCM</span></div>
                <div className="spec"><span>Key derivation</span><span>PBKDF2 · 310,000 rounds</span></div>
                <div className="spec"><span>Password stored</span><span className="t-red">NEVER</span></div>
                <div className="spec"><span>Auto-lock</span><span>5 MIN IDLE</span></div>
                <div className="spec"><span>Stored as</span><span>ENCRYPTED BLOB ONLY</span></div>
                <p className="vault-note" style={{ marginTop: "1rem" }}>Your master password unlocks the vault and never leaves this browser. The cloud only holds scrambled data, so if you forget the password nobody can recover it. Store it somewhere safe.</p>
              </section>
            </div>
          )}

          {tab === "folders" && !folderId && <FoldersView folders={folders} setFolders={setFolders} open={openFolder} />}
          {tab === "folders" && folderId && (openFolderObj
            ? <FolderPage key={openFolderObj.id} folder={openFolderObj} setFolders={setFolders} setTodos={setTodos} back={() => go("folders")} />
            : <div className="card empty">That folder no longer exists. <button className="link-btn" onClick={() => go("folders")}>All folders →</button></div>)}
        </div>
      </main>

      <JarvisConsole
        data={{ todos, events, habits, folders, projects, appointments, options }}
        setters={{ setTodos, setEvents, setHabits, setFolders, setProjects, setAppointments }}
        navigate={(t, day) => { if (day) setSelectedDay(day); go(t); }} openFolder={openFolder} />

      <SearchPalette open={searchOpen} setOpen={setSearchOpen} todos={todos} events={events} appointments={appointments}
        habits={habits} projects={projects} folders={folders}
        onPick={(t, day) => { if (day) setSelectedDay(day); go(t); }} />

      <nav className="bottom-nav">
        {MOBILE_MAIN.map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          return (
            <button key={id} className={tab === id && !moreOpen ? "active" : ""} onClick={() => go(id)}>
              <Icon name={t.icon} size={20} />{t.label}
            </button>
          );
        })}
        <button className={!MOBILE_MAIN.includes(tab) || moreOpen ? "active" : ""} onClick={() => setMoreOpen((o) => !o)}>
          <Icon name="more" size={20} />More
        </button>
      </nav>
      {moreOpen && (
        <div className="sheet-backdrop" onClick={() => setMoreOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            {TABS.filter((t) => !MOBILE_MAIN.includes(t.id)).map((t) => (
              <button key={t.id} className={`sheet-item ${tab === t.id ? "active" : ""}`} style={{ ["--c" as string]: t.color }} onClick={() => go(t.id)}>
                <span className="tile-icon"><Icon name={t.icon} size={20} /></span>
                <span>{t.label}</span>
                {counts[t.id] ? <span className="count mono">{counts[t.id]}</span> : null}
              </button>
            ))}
          </div>
        </div>
      )}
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

function BootScreen() {
  return (
    <div className="boot">
      <div className="boot-ring" />
      <div className="boot-text mono">LOADING YOUR DATA…</div>
    </div>
  );
}
