import { dayKey } from "./useStoredState";
import { CalEvent, Folder, Habit, Todo } from "./types";

const off = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d); };

export const SEED_TODOS: Todo[] = [
  { id: "t1", text: "Plan out the week", done: false },
  { id: "t2", text: "Review the new dashboard design", done: false },
  { id: "t3", text: "Email teacher about the project deadline", done: false },
  { id: "t4", text: "Book dentist appointment", done: false },
  { id: "t5", text: "Set up the J.A.R.V.I.S project", done: true },
  { id: "t6", text: "Back up laptop files", done: true },
];

export const seedEvents = (): CalEvent[] => [
  { id: "e1", date: off(0), time: "09:00", title: "Morning review", color: "#3da2ff" },
  { id: "e2", date: off(0), time: "16:30", title: "Deep work block", color: "#9b6bff" },
  { id: "e3", date: off(0), time: "19:00", title: "Gym session", color: "#22f08a" },
  { id: "e4", date: off(1), time: "11:00", title: "Study group", color: "#3da2ff" },
  { id: "e5", date: off(3), time: "14:00", title: "Project check-in", color: "#9b6bff" },
  { id: "e6", date: off(5), time: "", title: "Application deadline", color: "#ff3d5e" },
];

const days = (...n: number[]) => n.map((x) => off(-x));
export const seedHabits = (): Habit[] => [
  { id: "h1", name: "Workout", log: days(1, 2, 4, 5, 6) },
  { id: "h2", name: "Read 20 min", log: days(0, 1, 2, 3) },
  { id: "h3", name: "Sleep by 11", log: days(2, 3, 6) },
  { id: "h4", name: "Drink 3L water", log: days(0, 1, 3, 4, 5, 6) },
  { id: "h5", name: "No phone after 10", log: days(1, 5) },
];

const fi = (...texts: [string, boolean][]) => texts.map(([text, done], i) => ({ id: `s${i}${text.length}`, text, done }));
export const SEED_FOLDERS: Folder[] = [
  { id: "f1", name: "School", status: "Urgent", color: "#ff3d5e", notes: "", items: fi(["Finish math homework", false], ["Study for history test", false], ["Submit lab report", true]) },
  { id: "f2", name: "J.A.R.V.I.S build", status: "Active", color: "#3da2ff", notes: "", items: fi(["Dashboard design", true], ["Vault with master password", true], ["Sign-in and sync", false], ["Voice assistant", false]) },
  { id: "f3", name: "Applications", status: "Ongoing", color: "#9b6bff", notes: "", items: fi(["Shortlist programs", true], ["Draft personal essay", false]) },
  { id: "f4", name: "Health & fitness", status: "Active", color: "#22f08a", notes: "", items: fi(["Plan weekly workouts", true], ["Meal prep Sundays", false]) },
  { id: "f5", name: "Finances", status: "Paused", color: "#3da2ff", notes: "", items: fi(["Track monthly spending", false]) },
  { id: "f6", name: "Side projects", status: "Done", color: "#9b6bff", notes: "", items: fi(["Launch portfolio site", true]) },
];
