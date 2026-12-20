export type TodoScope = "daily" | "weekly" | "long";
export type Todo = { id: string; text: string; done: boolean; scope: TodoScope; repeats?: boolean; doneOn?: string };
export type Repeat = "none" | "daily" | "weekly" | "monthly";
export type CalEvent = { id: string; date: string; time: string; title: string; color: string; repeat?: Repeat };
export type Habit = { id: string; name: string; log: string[]; goal?: number };
export type FolderItem = { id: string; text: string; done: boolean };
export type FolderStatus = "Active" | "Urgent" | "Ongoing" | "Paused" | "Done";
export type Folder = { id: string; name: string; status: FolderStatus; color: string; notes: string; items: FolderItem[] };
export type ProjectCategory = "Coding" | "Venture" | "Learning" | "Other";
export type Project = { id: string; name: string; url: string; category: ProjectCategory; description: string; status: "Idea" | "Building" | "Live" | "Paused"; addedAt: string };
export type ApptKind = "Medical" | "School" | "Work" | "Personal";
export type Appointment = { id: string; title: string; date: string; time: string; location: string; kind: ApptKind; notes: string };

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
