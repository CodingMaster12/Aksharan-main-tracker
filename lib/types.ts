export type TodoScope = "daily" | "weekly" | "long";
export type Todo = { id: string; text: string; done: boolean; scope: TodoScope; repeats?: boolean; doneOn?: string; due?: string };
export type Repeat = "none" | "daily" | "weekly" | "monthly";
export type CalEvent = { id: string; date: string; time: string; title: string; color: string; repeat?: Repeat };
export type Habit = { id: string; name: string; log: string[]; goal?: number };
export type FolderItem = { id: string; text: string; done: boolean; due?: string };
export type JournalEntry = { id: string; date: string; text: string };
export type FolderLink = { id: string; label: string; url: string };
export type FolderStatus = "Active" | "Urgent" | "Ongoing" | "Paused" | "Done";
export type Folder = { id: string; name: string; status: FolderStatus; color: string; notes: string; items: FolderItem[]; journal?: JournalEntry[]; links?: FolderLink[] };
/** Built in: Coding, Venture, Learning, Other. You can add your own. */
export type ProjectCategory = string;
export type Project = { id: string; name: string; url: string; category: ProjectCategory; description: string; status: "Idea" | "Building" | "Live" | "Paused"; addedAt: string };
/** Built in: Medical, School, Work, Personal. You can add your own. */
export type ApptKind = string;
export type Appointment = { id: string; title: string; date: string; time: string; location: string; kind: ApptKind; notes: string };

/** One of your own option types (an appointment type or project category). */
export type CustomOption = { id: string; list: "appointment" | "project"; label: string; color: string };

export const uid = () => Math.random().toString(36).slice(2, 10);

/** Does this event happen on day `k` (YYYY-MM-DD)? Handles repeating events. */
export function occursOn(e: CalEvent, k: string) {
  if (e.date === k) return true;
  if (!e.repeat || e.repeat === "none" || k < e.date) return false;
  if (e.repeat === "daily") return true;
  const a = new Date(e.date + "T00:00"), b = new Date(k + "T00:00");
  if (e.repeat === "weekly") return a.getDay() === b.getDay();
  return a.getDate() === b.getDate(); // monthly
}
/** Events on day `k`, with repeating ones placed on that day. */
export const eventsOn = (events: CalEvent[], k: string) =>
  events.filter((e) => occursOn(e, k)).map((e) => (e.date === k ? e : { ...e, date: k }));

/** Anything with a due date: a to-do or a folder task. */
export type DueItem = { id: string; text: string; due: string; done: boolean; source: "todo" | "folder"; folderId?: string; folderName?: string; color: string };
export function dueItems(todos: Todo[], folders: Folder[]): DueItem[] {
  return [
    ...todos.filter((t) => t.due).map((t) => ({ id: t.id, text: t.text, due: t.due!, done: t.done, source: "todo" as const, color: "#ffb547" })),
    ...folders.flatMap((f) => f.items.filter((i) => i.due).map((i) => ({
      id: i.id, text: i.text, due: i.due!, done: i.done, source: "folder" as const, folderId: f.id, folderName: f.name, color: f.color,
    }))),
  ].sort((a, b) => a.due.localeCompare(b.due));
}
/** "Due today", "in 3 days", "2 days late". */
export function dueLabel(due: string, today: string) {
  const days = Math.round((new Date(due + "T00:00").getTime() - new Date(today + "T00:00").getTime()) / 864e5);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days > 1) return `in ${days} days`;
  return `${-days} day${days === -1 ? "" : "s"} late`;
}
