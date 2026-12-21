"use client";
// Runs J.A.R.V.I.S tool calls against the planner's live data in the browser.
import { Appointment, CalEvent, CustomOption, Folder, Habit, Project, Todo, dueItems, eventsOn, uid } from "./types";
import { BASE_APPT, BASE_PROJECT } from "./options";
import { dayKey } from "./useStoredState";
import { streak } from "@/components/HabitCard";
import type { Section } from "./jarvisTools";

type Setter<T> = (fn: (prev: T[]) => T[]) => void;
export type PlannerData = {
  todos: Todo[]; events: CalEvent[]; habits: Habit[]; folders: Folder[]; projects: Project[]; appointments: Appointment[];
  options?: CustomOption[];
};
export type PlannerSetters = {
  setTodos: Setter<Todo>; setEvents: Setter<CalEvent>; setHabits: Setter<Habit>;
  setFolders: Setter<Folder>; setProjects: Setter<Project>; setAppointments: Setter<Appointment>;
};
export type ExecEnv = {
  data: () => PlannerData;
  set: PlannerSetters;
  confirm: (question: string) => Promise<boolean>;
  navigate: (tab: string, date?: string) => void;
  /** Open one folder's own page. */
  openFolder?: (id: string) => void;
  /** Called as J.A.R.V.I.S works on an item, so the screen can jump to it and highlight it. */
  touched?: (section: Section, label: string, date?: string) => void;
};

const COLORS = ["#3da2ff", "#9b6bff", "#22f08a"];
const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00"));
const isTime = (s: unknown): s is string => typeof s === "string" && (s === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(s));
const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const oneOf = <T extends string>(v: unknown, opts: readonly T[], dflt: T): T => (opts.includes(v as T) ? (v as T) : dflt);
const fail = (msg: string): never => { throw new Error(msg); };

const ALLOWED: Record<Section, string[]> = {
  events: ["title", "date", "time", "repeat", "color"],
  appointments: ["title", "date", "time", "location", "kind", "notes"],
  todos: ["text", "scope", "repeats", "due"],
  habits: ["name", "goal"],
  projects: ["name", "url", "category", "description", "status"],
  folders: ["name", "status", "notes"],
};
const ENUMS: Record<string, readonly string[]> = {
  repeat: ["none", "daily", "weekly", "monthly"],
  scope: ["daily", "weekly", "long"],
  status: ["Idea", "Building", "Live", "Paused", "Active", "Urgent", "Ongoing", "Done"],
};
const apptTypes = (env: ExecEnv) => [...Object.keys(BASE_APPT), ...(env.data().options ?? []).filter((o) => o.list === "appointment").map((o) => o.label)];
const projectTypes = (env: ExecEnv) => [...BASE_PROJECT.map((b) => b.id), ...(env.data().options ?? []).filter((o) => o.list === "project").map((o) => o.label)];
/** Match a spoken type to an existing one (any case); fall back to the default. */
function pickLabel(v: unknown, list: string[], dflt: string) {
  const want = typeof v === "string" ? v.trim().toLowerCase() : "";
  return list.find((x) => x.toLowerCase() === want) ?? list.find((x) => want && (x.toLowerCase().startsWith(want) || want.startsWith(x.toLowerCase()))) ?? dflt;
}
const labelOf = (section: Section, item: Record<string, unknown>) => String(item.title ?? item.text ?? item.name ?? "that item");

function cleanChanges(section: Section, changes: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(changes ?? {})) {
    if (!ALLOWED[section].includes(k)) fail(`Field "${k}" can't be changed on ${section}.`);
    if (k === "date" && !isDate(v)) fail("date must be YYYY-MM-DD");
    if (k === "due") { if (v === "" || v === null) { out.due = undefined; continue; } if (!isDate(v)) fail("due must be YYYY-MM-DD or empty"); }
    if ((k === "kind" || k === "category") && (typeof v !== "string" || !v.trim() || v.length > 40)) fail(`${k} must be a short name`);
    if (k === "time" && !isTime(v)) fail("time must be HH:MM or empty");
    if (ENUMS[k] && !ENUMS[k].includes(v as string)) fail(`Invalid ${k}: ${String(v)}`);
    if (k === "repeats" && typeof v !== "boolean") fail("repeats must be true or false");
    if (k === "goal" && !(Number.isInteger(v) && (v as number) > 0)) fail("goal must be a positive whole number");
    out[k] = typeof v === "string" ? v.trim().slice(0, 2000) : v;
  }
  if (!Object.keys(out).length && !("due" in out)) fail("No changes given.");
  return out;
}

function setterFor(env: ExecEnv, section: Section) {
  const m = {
    events: env.set.setEvents, appointments: env.set.setAppointments, todos: env.set.setTodos,
    habits: env.set.setHabits, projects: env.set.setProjects, folders: env.set.setFolders,
  } as unknown as Record<Section, Setter<{ id: string }>>;
  return m[section];
}
function find(env: ExecEnv, section: Section, id: string) {
  const list = (env.data() as unknown as Record<Section, { id: string }[]>)[section];
  if (!list) fail(`Unknown section ${section}`);
  return list.find((x) => x.id === id) ?? fail(`No ${section} item with id ${id}. Check the snapshot.`);
}

/** Run one tool call. Returns a short result string for Claude. */
export async function runTool(name: string, input: Record<string, unknown>, env: ExecEnv): Promise<string> {
  const today = dayKey(new Date());
  switch (name) {
    case "add_event": {
      const title = str(input.title) || fail("title is required");
      const date = isDate(input.date) ? input.date : fail("date must be YYYY-MM-DD");
      const time = input.time === undefined ? "" : isTime(input.time) ? input.time : fail("time must be HH:MM");
      const repeat = oneOf(input.repeat, ["none", "daily", "weekly", "monthly"] as const, "none");
      const id = uid();
      env.set.setEvents((all) => [...all, { id, title, date, time, repeat, color: COLORS[all.length % 3] }]);
      env.touched?.("events", title, date);
      return `Added event "${title}" on ${date}${time ? " at " + time : ""}${repeat !== "none" ? ", repeating " + repeat : ""}. id ${id}`;
    }
    case "add_appointment": {
      const title = str(input.title) || fail("title is required");
      const date = isDate(input.date) ? input.date : fail("date must be YYYY-MM-DD");
      const time = input.time === undefined ? "" : isTime(input.time) ? input.time : fail("time must be HH:MM");
      const kind = pickLabel(input.kind, apptTypes(env), "Personal");
      const id = uid();
      env.set.setAppointments((all) => [...all, { id, title, date, time, kind, location: str(input.location), notes: str(input.notes, 2000) }]);
      env.touched?.("appointments", title, date);
      return `Added appointment "${title}" on ${date}${time ? " at " + time : ""}. id ${id}`;
    }
    case "add_todo": {
      const text = str(input.text) || fail("text is required");
      const scope = oneOf(input.scope, ["daily", "weekly", "long"] as const, "daily");
      const id = uid();
      const due = input.due === undefined || input.due === "" ? undefined : isDate(input.due) ? input.due : fail("due must be YYYY-MM-DD");
      env.set.setTodos((all) => [...all, { id, text, scope, done: false, repeats: input.repeats === true && scope === "daily", ...(due ? { due } : {}) }]);
      env.touched?.("todos", text);
      return `Added ${scope} to-do "${text}"${due ? ", due " + due : ""}. id ${id}`;
    }
    case "add_habit": {
      const name = str(input.name) || fail("name is required");
      const id = uid();
      const goal = Number.isInteger(input.goal) && (input.goal as number) > 0 ? (input.goal as number) : undefined;
      env.set.setHabits((all) => [...all, { id, name, log: [], goal }]);
      env.touched?.("habits", name);
      return `Now tracking habit "${name}". id ${id}`;
    }
    case "add_project": {
      const name = str(input.name) || fail("name is required");
      const id = uid();
      env.set.setProjects((all) => [...all, {
        id, name, url: str(input.url), description: str(input.description, 2000), addedAt: today,
        category: pickLabel(input.category, projectTypes(env), "Other"),
        status: oneOf(input.status, ["Idea", "Building", "Live", "Paused"] as const, "Idea"),
      }]);
      env.touched?.("projects", name);
      return `Saved project "${name}". id ${id}`;
    }
    case "add_folder": {
      const name = str(input.name) || fail("name is required");
      const id = uid();
      env.set.setFolders((all) => [...all, {
        id, name, color: COLORS[all.length % 3], notes: str(input.notes, 4000), items: [], journal: [], links: [],
        status: oneOf(input.status, ["Active", "Urgent", "Ongoing", "Paused", "Done"] as const, "Active"),
      }]);
      env.touched?.("folders", name);
      return `Created folder "${name}". id ${id}`;
    }
    case "add_folder_item": {
      const f = find(env, "folders", str(input.folder_id)) as Folder;
      const text = str(input.text) || fail("text is required");
      const due = input.due === undefined || input.due === "" ? undefined : isDate(input.due) ? input.due : fail("due must be YYYY-MM-DD");
      const id = uid();
      env.set.setFolders((all) => all.map((x) => (x.id === f.id ? { ...x, items: [...x.items, { id, text, done: false, ...(due ? { due } : {}) }] } : x)));
      env.openFolder?.(f.id); env.touched?.("folders", text);
      return `Added "${text}" to folder "${f.name}"${due ? ", due " + due : ""}. id ${id}`;
    }
    case "update_folder_item": {
      const f = find(env, "folders", str(input.folder_id)) as Folder;
      const it = f.items.find((i) => i.id === str(input.item_id)) ?? fail(`No task with id ${str(input.item_id)} in "${f.name}".`);
      const p: Partial<typeof it> = {};
      if (typeof input.text === "string" && input.text.trim()) p.text = str(input.text);
      if (typeof input.done === "boolean") p.done = input.done;
      if (input.due !== undefined) p.due = input.due === "" || input.due === null ? undefined : isDate(input.due) ? input.due : fail("due must be YYYY-MM-DD or empty");
      if (!Object.keys(p).length) fail("No changes given.");
      env.set.setFolders((all) => all.map((x) => (x.id === f.id ? { ...x, items: x.items.map((i) => (i.id === it.id ? { ...i, ...p } : i)) } : x)));
      env.openFolder?.(f.id); env.touched?.("folders", p.text ?? it.text);
      return `Updated "${it.text}" in "${f.name}": ${JSON.stringify(p)}`;
    }
    case "add_journal_entry": {
      const f = find(env, "folders", str(input.folder_id)) as Folder;
      const text = str(input.text, 8000) || fail("text is required");
      const date = input.date === undefined ? today : isDate(input.date) ? input.date : fail("date must be YYYY-MM-DD");
      env.set.setFolders((all) => all.map((x) => (x.id === f.id ? { ...x, journal: [{ id: uid(), date, text }, ...(x.journal ?? [])] } : x)));
      env.openFolder?.(f.id);
      return `Wrote a journal entry in "${f.name}" for ${date}.`;
    }
    case "add_folder_link": {
      const f = find(env, "folders", str(input.folder_id)) as Folder;
      let url = str(input.url, 2000) || fail("url is required");
      if (!/^https?:\/\//i.test(url)) url = "https://" + url;
      try { new URL(url); } catch { fail("That isn't a valid link."); }
      const label = str(input.label, 120);
      env.set.setFolders((all) => all.map((x) => (x.id === f.id ? { ...x, links: [...(x.links ?? []), { id: uid(), label, url }] } : x)));
      env.openFolder?.(f.id); if (label) env.touched?.("folders", label);
      return `Saved link ${label || url} in "${f.name}".`;
    }
    case "set_todo_done": {
      const t = find(env, "todos", str(input.id)) as Todo;
      const done = input.done !== false;
      env.set.setTodos((all) => all.map((x) => (x.id === t.id ? { ...x, done } : x)));
      env.touched?.("todos", t.text);
      return `${done ? "Ticked" : "Unticked"} "${t.text}".`;
    }
    case "log_habit": {
      const h = find(env, "habits", str(input.id)) as Habit;
      const date = input.date === undefined ? today : isDate(input.date) ? input.date : fail("date must be YYYY-MM-DD");
      const done = input.done !== false;
      env.set.setHabits((all) => all.map((x) => x.id !== h.id ? x : {
        ...x, log: done ? (x.log.includes(date) ? x.log : [...x.log, date]) : x.log.filter((d) => d !== date),
      }));
      env.touched?.("habits", h.name);
      const log = done ? [...new Set([...h.log, date])] : h.log.filter((d) => d !== date);
      return `${done ? "Logged" : "Unlogged"} "${h.name}" for ${date}. Streak now ${streak(log)} day${streak(log) === 1 ? "" : "s"}.`;
    }
    case "update_item": {
      const section = oneOf(input.section, ["events", "appointments", "todos", "habits", "projects", "folders"] as const, "events");
      const item = find(env, section, str(input.id));
      const changes = cleanChanges(section, input.changes as Record<string, unknown>);
      setterFor(env, section)((all) => all.map((x) => (x.id === item.id ? { ...x, ...changes } : x)));
      { const it = { ...item, ...changes } as Record<string, unknown>; env.touched?.(section, labelOf(section, it), typeof it.date === "string" ? it.date : undefined); }
      return `Updated ${labelOf(section, item as Record<string, unknown>)}: ${JSON.stringify(changes)}`;
    }
    case "delete_item": {
      const section = oneOf(input.section, ["events", "appointments", "todos", "habits", "projects", "folders"] as const, "events");
      const item = find(env, section, str(input.id)) as Record<string, unknown> & { id: string };
      const label = labelOf(section, item);
      const what = { events: "the event", appointments: "the appointment", todos: "the to-do", habits: "the habit", projects: "the project", folders: "the folder" }[section];
      env.touched?.(section, label, typeof item.date === "string" ? item.date : undefined);
      const ok = await env.confirm(`Delete ${what} "${label}"? Say yes or no.`);
      if (!ok) return `The user said no. Nothing was deleted.`;
      setterFor(env, section)((all) => all.filter((x) => x.id !== item.id));
      return `Deleted ${what} "${label}".`;
    }
    case "open_tab": {
      const tab = oneOf(input.tab, ["home", "calendar", "appointments", "tasks", "habits", "projects", "folders", "vault"] as const, "home");
      const fid = str(input.folder_id);
      if (tab === "folders" && fid && env.data().folders.some((f) => f.id === fid)) { env.openFolder?.(fid); return "Showing that folder."; }
      env.navigate(tab, isDate(input.date) ? input.date : undefined);
      return `Showing ${tab}.`;
    }
    default:
      return fail(`Unknown tool ${name}`);
  }
}

/** A compact text snapshot of the planner for Claude to read. */
export function snapshot(d: PlannerData) {
  const now = new Date();
  const today = dayKey(now);
  const plus = (n: number) => dayKey(new Date(now.getTime() + n * 864e5));
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const lines: string[] = [];
  lines.push(`Now: ${now.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })} (${today}), ${now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}, time zone ${tz}.`);

  lines.push("\nSCHEDULE, next 14 days (date | time | title | type | id):");
  const sched: string[] = [];
  for (let i = 0; i <= 14; i++) {
    const k = plus(i);
    eventsOn(d.events, k).forEach((e) => sched.push(`${k} | ${e.time || "all day"} | ${e.title} | event${e.repeat && e.repeat !== "none" ? " (repeats " + e.repeat + ")" : ""} | ${e.id}`));
    d.appointments.filter((a) => a.date === k).forEach((a) => sched.push(`${k} | ${a.time || "all day"} | ${a.title}${a.location ? " @ " + a.location : ""} | ${a.kind} appointment | ${a.id}`));
  }
  sched.sort();
  lines.push(...(sched.length ? sched : ["(nothing scheduled)"]));

  const past = plus(-30);
  const otherEv = d.events.filter((e) => (e.date < today && e.date >= past && (!e.repeat || e.repeat === "none")) || e.date > plus(14)).slice(0, 80);
  if (otherEv.length) {
    lines.push("\nOTHER EVENTS (past 30 days and later than 2 weeks):");
    otherEv.forEach((e) => lines.push(`${e.date} | ${e.time || "all day"} | ${e.title} | ${e.id}`));
  }
  const otherAp = d.appointments.filter((a) => (a.date < today && a.date >= past) || a.date > plus(14)).slice(0, 60);
  if (otherAp.length) {
    lines.push("\nOTHER APPOINTMENTS:");
    otherAp.forEach((a) => lines.push(`${a.date} | ${a.time || "all day"} | ${a.title} | ${a.kind} | ${a.id}`));
  }

  lines.push("\nTO-DOS (scope | done? | text | id):");
  lines.push(...(d.todos.length ? d.todos.slice(0, 200).map((t) => `${t.scope}${t.repeats ? " (repeats daily)" : ""} | ${t.done ? "done" : "open"} | ${t.text}${t.due ? " | due " + t.due : ""} | ${t.id}`) : ["(none)"]));

  const open = dueItems(d.todos, d.folders).filter((x) => !x.done);
  lines.push("\nDEADLINES, open (due | text | where):");
  lines.push(...(open.length ? open.slice(0, 60).map((x) => `${x.due}${x.due < today ? " (OVERDUE)" : x.due === today ? " (TODAY)" : ""} | ${x.text} | ${x.source === "folder" ? "folder " + x.folderName : "to-do"}`) : ["(none)"]));

  lines.push("\nHABITS (name | done today? | streak | goal | id):");
  lines.push(...(d.habits.length ? d.habits.map((h) => `${h.name} | ${h.log.includes(today) ? "done today" : "not yet today"} | ${streak(h.log)} days | ${h.goal ?? "-"} | ${h.id}`) : ["(none)"]));

  lines.push("\nPROJECTS (name | status | category | id):");
  lines.push(...(d.projects.length ? d.projects.slice(0, 80).map((p) => `${p.name} | ${p.status} | ${p.category} | ${p.id}`) : ["(none)"]));

  lines.push("\nFOLDERS (name | status | journal entries | links | id), each followed by its tasks (done? | text | due | item id):");
  if (!d.folders.length) lines.push("(none)");
  d.folders.slice(0, 40).forEach((f) => {
    lines.push(`${f.name} | ${f.status} | ${(f.journal ?? []).length} | ${(f.links ?? []).map((l) => l.label || l.url).join("; ") || "-"} | ${f.id}`);
    f.items.slice(0, 40).forEach((i) => lines.push(`  - ${i.done ? "done" : "open"} | ${i.text} | ${i.due ?? "-"} | ${i.id}`));
  });

  const own = d.options ?? [];
  lines.push(`\nAPPOINTMENT TYPES: ${[...Object.keys(BASE_APPT), ...own.filter((o) => o.list === "appointment").map((o) => o.label)].join(", ")}`);
  lines.push(`PROJECT CATEGORIES: ${[...BASE_PROJECT.map((b) => b.id), ...own.filter((o) => o.list === "project").map((o) => o.label)].join(", ")}`);
  return lines.join("\n");
}

// ---- Plan overview: what each planned tool call will do, in plain words ----
const niceDate = (k: unknown) => {
  if (!isDate(k)) return "";
  const today = dayKey(new Date());
  const tomorrow = dayKey(new Date(Date.now() + 864e5));
  if (k === today) return "today";
  if (k === tomorrow) return "tomorrow";
  const d = new Date(k + "T00:00");
  const days = (d.getTime() - new Date(today + "T00:00").getTime()) / 864e5;
  return d.toLocaleDateString(undefined, days > 0 && days < 7 ? { weekday: "long" } : { weekday: "short", month: "short", day: "numeric" });
};
const niceTime = (t: unknown) => {
  if (typeof t !== "string" || !isTime(t) || !t) return "";
  const [h, m] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
};
const when = (date: unknown, time: unknown) => [niceDate(date), niceTime(time) && "at " + niceTime(time)].filter(Boolean).join(" ") || "";

export type PlanStep = { icon: string; text: string; danger?: boolean; quiet?: boolean };

/** Describe one planned tool call for the confirm screen. */
export function describeCall(name: string, i: Record<string, unknown>, d: PlannerData): PlanStep {
  const q = (v: unknown) => `“${String(v ?? "").trim()}”`;
  const byId = <T extends { id: string }>(list: T[], id: unknown) => list.find((x) => x.id === id);
  const folder = byId(d.folders, i.folder_id);
  const sectionList = (s: unknown) => (d as unknown as Record<string, { id: string }[]>)[String(s)] ?? [];
  const label = (s: unknown, id: unknown) => { const it = byId(sectionList(s), id) as Record<string, unknown> | undefined; return it ? String(it.title ?? it.text ?? it.name) : "an item"; };
  switch (name) {
    case "add_event": return { icon: "◷", text: `Add event ${q(i.title)} ${when(i.date, i.time) || ""}${i.repeat && i.repeat !== "none" ? `, repeating ${i.repeat}` : ""}`.trim() };
    case "add_appointment": return { icon: "✚", text: `Book ${q(i.title)} ${when(i.date, i.time)}${i.location ? ` at ${i.location}` : ""} · ${i.kind ?? "Personal"}` };
    case "add_todo": return { icon: "☐", text: `Add ${i.scope === "long" ? "long-term" : i.scope ?? "daily"} to-do ${q(i.text)}${isDate(i.due) ? `, due ${niceDate(i.due)}` : ""}${i.repeats ? ", repeating daily" : ""}` };
    case "add_habit": return { icon: "↻", text: `Start tracking habit ${q(i.name)}${i.goal ? ` (goal ${i.goal} days)` : ""}` };
    case "add_project": return { icon: "</>", text: `Save project ${q(i.name)}${i.category ? ` in ${i.category}` : ""}` };
    case "add_folder": return { icon: "▣", text: `Create folder ${q(i.name)}` };
    case "add_folder_item": return { icon: "▣", text: `Add task ${q(i.text)} to ${folder ? q(folder.name) : "a folder"}${isDate(i.due) ? `, due ${niceDate(i.due)}` : ""}` };
    case "update_folder_item": {
      const it = folder?.items.find((x) => x.id === i.item_id);
      const bits = [typeof i.done === "boolean" ? (i.done ? "tick off" : "untick") : "", typeof i.text === "string" ? `rename to ${q(i.text)}` : "",
        i.due !== undefined ? (i.due ? `due ${niceDate(i.due)}` : "clear due date") : ""].filter(Boolean).join(", ");
      return { icon: "▣", text: `${it ? q(it.text) : "Folder task"}: ${bits || "update"}` };
    }
    case "add_journal_entry": return { icon: "✎", text: `Journal in ${folder ? q(folder.name) : "a folder"}: ${q(String(i.text ?? "").slice(0, 90))}` };
    case "add_folder_link": return { icon: "↗", text: `Save link ${i.label ? q(i.label) : String(i.url)} in ${folder ? q(folder.name) : "a folder"}` };
    case "set_todo_done": return { icon: "✓", text: `${i.done === false ? "Untick" : "Tick off"} ${q(label("todos", i.id))}` };
    case "log_habit": return { icon: "✓", text: `${i.done === false ? "Unlog" : "Log"} ${q(label("habits", i.id))}${isDate(i.date) ? ` for ${niceDate(i.date)}` : " for today"}` };
    case "update_item": {
      const ch = Object.entries((i.changes as Record<string, unknown>) ?? {}).map(([k, v]) =>
        k === "date" || k === "due" ? `${k} → ${v ? niceDate(v) : "none"}` : k === "time" ? `time → ${niceTime(v) || "all day"}` : `${k} → ${String(v)}`).join(", ");
      return { icon: "✎", text: `Change ${q(label(i.section, i.id))}: ${ch}` };
    }
    case "delete_item": return { icon: "✕", text: `Delete ${q(label(i.section, i.id))}`, danger: true };
    case "open_tab": return { icon: "→", text: `Show ${i.tab}`, quiet: true };
    default: return { icon: "•", text: name };
  }
}
