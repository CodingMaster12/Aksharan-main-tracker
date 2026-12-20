"use client";
// Runs J.A.R.V.I.S tool calls against the planner's live data in the browser.
import { Appointment, CalEvent, Folder, Habit, Project, Todo, eventsOn, uid } from "./types";
import { dayKey } from "./useStoredState";
import { streak } from "@/components/HabitCard";
import type { Section } from "./jarvisTools";

type Setter<T> = (fn: (prev: T[]) => T[]) => void;
export type PlannerData = {
  todos: Todo[]; events: CalEvent[]; habits: Habit[]; folders: Folder[]; projects: Project[]; appointments: Appointment[];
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
  todos: ["text", "scope", "repeats"],
  habits: ["name", "goal"],
  projects: ["name", "url", "category", "description", "status"],
  folders: ["name", "status", "notes"],
};
const ENUMS: Record<string, readonly string[]> = {
  repeat: ["none", "daily", "weekly", "monthly"], kind: ["Medical", "School", "Work", "Personal"],
  scope: ["daily", "weekly", "long"], category: ["Coding", "Venture", "Learning", "Other"],
  status: ["Idea", "Building", "Live", "Paused", "Active", "Urgent", "Ongoing", "Done"],
};
const labelOf = (section: Section, item: Record<string, unknown>) => String(item.title ?? item.text ?? item.name ?? "that item");

function cleanChanges(section: Section, changes: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(changes ?? {})) {
    if (!ALLOWED[section].includes(k)) fail(`Field "${k}" can't be changed on ${section}.`);
    if (k === "date" && !isDate(v)) fail("date must be YYYY-MM-DD");
    if (k === "time" && !isTime(v)) fail("time must be HH:MM or empty");
    if (ENUMS[k] && !ENUMS[k].includes(v as string)) fail(`Invalid ${k}: ${String(v)}`);
    if (k === "repeats" && typeof v !== "boolean") fail("repeats must be true or false");
    if (k === "goal" && !(Number.isInteger(v) && (v as number) > 0)) fail("goal must be a positive whole number");
    out[k] = typeof v === "string" ? v.trim().slice(0, 2000) : v;
  }
  if (!Object.keys(out).length) fail("No changes given.");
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
      const kind = oneOf(input.kind, ["Medical", "School", "Work", "Personal"] as const, "Personal");
      const id = uid();
      env.set.setAppointments((all) => [...all, { id, title, date, time, kind, location: str(input.location), notes: str(input.notes, 2000) }]);
      env.touched?.("appointments", title, date);
      return `Added appointment "${title}" on ${date}${time ? " at " + time : ""}. id ${id}`;
    }
    case "add_todo": {
      const text = str(input.text) || fail("text is required");
      const scope = oneOf(input.scope, ["daily", "weekly", "long"] as const, "daily");
      const id = uid();
      env.set.setTodos((all) => [...all, { id, text, scope, done: false, repeats: input.repeats === true && scope === "daily" }]);
      env.touched?.("todos", text);
      return `Added ${scope} to-do "${text}". id ${id}`;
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
        category: oneOf(input.category, ["Coding", "Venture", "Learning", "Other"] as const, "Other"),
        status: oneOf(input.status, ["Idea", "Building", "Live", "Paused"] as const, "Idea"),
      }]);
      env.touched?.("projects", name);
      return `Saved project "${name}". id ${id}`;
    }
    case "add_folder": {
      const name = str(input.name) || fail("name is required");
      const id = uid();
      env.set.setFolders((all) => [...all, {
        id, name, color: COLORS[all.length % 3], notes: str(input.notes, 4000), items: [],
        status: oneOf(input.status, ["Active", "Urgent", "Ongoing", "Paused", "Done"] as const, "Active"),
      }]);
      env.touched?.("folders", name);
      return `Created folder "${name}". id ${id}`;
    }
    case "add_folder_item": {
      const f = find(env, "folders", str(input.folder_id)) as Folder;
      const text = str(input.text) || fail("text is required");
      env.set.setFolders((all) => all.map((x) => (x.id === f.id ? { ...x, items: [...x.items, { id: uid(), text, done: false }] } : x)));
      env.touched?.("folders", text);
      return `Added "${text}" to folder "${f.name}".`;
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
  lines.push(...(d.todos.length ? d.todos.slice(0, 200).map((t) => `${t.scope}${t.repeats ? " (repeats daily)" : ""} | ${t.done ? "done" : "open"} | ${t.text} | ${t.id}`) : ["(none)"]));

  lines.push("\nHABITS (name | done today? | streak | goal | id):");
  lines.push(...(d.habits.length ? d.habits.map((h) => `${h.name} | ${h.log.includes(today) ? "done today" : "not yet today"} | ${streak(h.log)} days | ${h.goal ?? "-"} | ${h.id}`) : ["(none)"]));

  lines.push("\nPROJECTS (name | status | category | id):");
  lines.push(...(d.projects.length ? d.projects.slice(0, 80).map((p) => `${p.name} | ${p.status} | ${p.category} | ${p.id}`) : ["(none)"]));

  lines.push("\nFOLDERS (name | status | open items | id):");
  lines.push(...(d.folders.length ? d.folders.slice(0, 40).map((f) => `${f.name} | ${f.status} | ${f.items.filter((i) => !i.done).map((i) => i.text).join("; ") || "-"} | ${f.id}`) : ["(none)"]));
  return lines.join("\n");
}
