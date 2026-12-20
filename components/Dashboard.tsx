"use client";
import { useEffect, useState } from "react";
import Nav from "./Nav";
import Hero from "./Hero";
import CalendarCard from "./CalendarCard";
import TodoCard from "./TodoCard";
import HabitCard from "./HabitCard";
import VaultCard from "./VaultCard";
import FoldersCard from "./FoldersCard";
import { dayKey, useStoredState } from "@/lib/useStoredState";
import { CalEvent, Folder, Habit, Todo } from "@/lib/types";


const SEED_TODOS: Todo[] = [
  { id: "t1", text: "Plan out the week", done: false },
  { id: "t2", text: "Review this dashboard design", done: false },
  { id: "t3", text: "Set up the J.A.R.V.I.S project", done: true },
];
const seedEvents = (today: string): CalEvent[] => [
  { id: "e1", date: today, time: "09:00", title: "Morning review", color: "#22d3ee" },
  { id: "e2", date: today, time: "16:30", title: "Deep work block", color: "#8b5cf6" },
];
const SEED_HABITS: Habit[] = [
  { id: "h1", name: "Workout", log: [] },
  { id: "h2", name: "Read 20 min", log: [] },
  { id: "h3", name: "Sleep by 11", log: [] },
  { id: "h4", name: "Drink 3L water", log: [] },
];
const fi = (...texts: [string, boolean][]) => texts.map(([text, done], i) => ({ id: `s${i}${text.length}`, text, done }));
const SEED_FOLDERS: Folder[] = [
  { id: "f1", name: "School", status: "Urgent", color: "var(--coral)", notes: "", items: fi(["Finish math homework", false], ["Study for history test", false], ["Submit lab report", true]) },
  { id: "f2", name: "J.A.R.V.I.S build", status: "Active", color: "var(--cyan)", notes: "", items: fi(["Dashboard design", true], ["Vault with master password", true], ["Sign-in and sync", false], ["Voice assistant", false]) },
  { id: "f3", name: "Applications", status: "Ongoing", color: "var(--purple)", notes: "", items: fi(["Shortlist programs", true], ["Draft personal essay", false]) },
  { id: "f4", name: "Health & fitness", status: "Active", color: "#c7b2ff", notes: "", items: fi(["Plan weekly workouts", false]) },
];

export default function Dashboard() {
  // Dates depend on the viewer's clock, so the date-based UI renders only after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const today = dayKey(new Date());
  const [todos, setTodos] = useStoredState("jarvis.todos", SEED_TODOS);
  const [events, setEvents] = useStoredState("jarvis.events", seedEvents(today));
  const [habits, setHabits] = useStoredState("jarvis.habits", SEED_HABITS);
  const [folders, setFolders] = useStoredState("jarvis.folders.v2", SEED_FOLDERS);

  const stats = {
    tasks: todos.filter((t) => !t.done).length,
    habits: `${habits.filter((h) => h.log.includes(today)).length}/${habits.length}`,
    events: events.filter((e) => e.date === today).length,
  };

  return (
    <main className="shell">
      <Nav />
      <Hero stats={stats} />
      {mounted && <div className="grid">
        <CalendarCard events={events} setEvents={setEvents} />
        <TodoCard todos={todos} setTodos={setTodos} />
        <HabitCard habits={habits} setHabits={setHabits} />
        <VaultCard />
        <FoldersCard folders={folders} setFolders={setFolders} />
      </div>}
      <footer className="footer">
        <span>J.A.R.V.I.S · Central planner</span>
        <span>Data is saved in this browser for now</span>
      </footer>
    </main>
  );
}
