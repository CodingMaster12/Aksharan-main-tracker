import { dayKey } from "./useStoredState";
import { Appointment, CalEvent, Folder, Habit, Project, Todo } from "./types";

const off = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d); };

export const SEED_TODOS: Todo[] = [
  { id: "t1", text: "Plan out the day", done: true, scope: "daily" },
  { id: "t2", text: "Review the new dashboard design", done: false, scope: "daily" },
  { id: "t3", text: "Reply to emails", done: false, scope: "daily" },
  { id: "t4", text: "30 min of reading", done: false, scope: "daily" },
  { id: "t5", text: "Email teacher about the project deadline", done: false, scope: "weekly" },
  { id: "t6", text: "Book dentist appointment", done: true, scope: "weekly" },
  { id: "t7", text: "Grocery run", done: false, scope: "weekly" },
  { id: "t8", text: "Finish J.A.R.V.I.S back-end", done: false, scope: "long" },
  { id: "t9", text: "Submit university applications", done: false, scope: "long" },
  { id: "t10", text: "Save for a new laptop", done: false, scope: "long" },
];

export const seedEvents = (): CalEvent[] => [
  { id: "e1", date: off(0), time: "09:00", title: "Morning review", color: "#3da2ff" },
  { id: "e2", date: off(0), time: "13:00", title: "Lunch with friends", color: "#22f08a" },
  { id: "e3", date: off(0), time: "16:30", title: "Deep work block", color: "#9b6bff" },
  { id: "e4", date: off(0), time: "19:00", title: "Gym session", color: "#22f08a" },
  { id: "e5", date: off(1), time: "11:00", title: "Study group", color: "#3da2ff" },
  { id: "e6", date: off(3), time: "14:00", title: "Project check-in", color: "#9b6bff" },
  { id: "e7", date: off(5), time: "", title: "Application deadline", color: "#ff3d5e" },
];

const days = (...n: number[]) => n.map((x) => off(-x));
export const seedHabits = (): Habit[] => [
  { id: "h1", name: "Workout", log: days(1, 2, 3, 4, 5, 6, 7, 8), goal: 30 },
  { id: "h2", name: "Read 20 min", log: days(0, 1, 2, 3), goal: 21 },
  { id: "h3", name: "Sleep by 11", log: days(2, 3, 6), goal: 21 },
  { id: "h4", name: "Drink 3L water", log: days(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15), goal: 21 },
  { id: "h5", name: "No phone after 10", log: days(1, 5), goal: 7 },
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

export const seedProjects = (): Project[] => [
  { id: "p1", name: "J.A.R.V.I.S", url: "https://github.com/CodingMaster12/Aksharan-main-tracker", category: "Coding", description: "Personal command center with a voice assistant on the way.", status: "Building", addedAt: off(0) },
  { id: "p2", name: "Portfolio website", url: "https://example.com", category: "Coding", description: "Showcase of projects, resume and contact.", status: "Live", addedAt: off(-6) },
  { id: "p3", name: "Tutoring startup", url: "https://example.com/pitch", category: "Venture", description: "Peer tutoring marketplace for high schoolers. Pitch deck + notes.", status: "Idea", addedAt: off(-3) },
  { id: "p4", name: "Reselling side hustle", url: "https://example.com/store", category: "Venture", description: "Sneaker and tech reselling. Inventory sheet and store link.", status: "Paused", addedAt: off(-20) },
  { id: "p5", name: "CS50 course", url: "https://cs50.harvard.edu", category: "Learning", description: "Working through problem sets.", status: "Building", addedAt: off(-12) },
];

export const seedAppointments = (): Appointment[] => [
  { id: "a1", title: "Dentist check-up", date: off(2), time: "10:30", location: "Downtown Dental", kind: "Medical", notes: "Bring insurance card" },
  { id: "a2", title: "Guidance counsellor", date: off(1), time: "14:15", location: "School, Room 204", kind: "School", notes: "Talk about course selection" },
  { id: "a3", title: "Haircut", date: off(0), time: "17:30", location: "Main St Barbers", kind: "Personal", notes: "" },
  { id: "a4", title: "Internship interview", date: off(6), time: "15:00", location: "Video call", kind: "Work", notes: "Prep STAR answers" },
  { id: "a5", title: "Eye exam", date: off(-4), time: "09:00", location: "Vision Centre", kind: "Medical", notes: "" },
];
