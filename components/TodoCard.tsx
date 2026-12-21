"use client";
import { useState } from "react";
import { dayKey } from "@/lib/useStoredState";
import { Folder, Todo, TodoScope, dueItems, dueLabel, uid } from "@/lib/types";
import DueButton from "./DueButton";

export const SCOPES: { id: TodoScope; label: string; hint: string; color: string }[] = [
  { id: "daily", label: "Daily", hint: "Today's tasks", color: "var(--green)" },
  { id: "weekly", label: "Weekly", hint: "This week", color: "var(--blue-bright)" },
  { id: "long", label: "Long-term", hint: "Bigger goals", color: "var(--purple)" },
];

type View = TodoScope | "deadlines";
const DEADLINE_COLOR = "#ffb547";

export default function TodoCard({ todos, setTodos, folders, setFolders, openFolder }: {
  todos: Todo[]; setTodos: (fn: (t: Todo[]) => Todo[]) => void;
  folders: Folder[]; setFolders: (fn: (f: Folder[]) => Folder[]) => void;
  openFolder: (id: string) => void;
}) {
  const [view, setView] = useState<View>("daily");
  const [text, setText] = useState("");
  const [due, setDue] = useState(dayKey(new Date(Date.now() + 7 * 864e5)));
  const today = dayKey(new Date());
  const scope: TodoScope = view === "deadlines" ? "long" : view;
  const list = todos.filter((t) => t.scope === scope);
  const done = list.filter((t) => t.done).length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
  const meta = view === "deadlines"
    ? { id: "long" as TodoScope, label: "Deadline", hint: "Anything with a due date", color: DEADLINE_COLOR }
    : SCOPES.find((s) => s.id === scope)!;
  const deadlines = dueItems(todos, folders);
  const openDeadlines = deadlines.filter((d) => !d.done);

  return (
    <div className="card">
      <div className="card-head">
        <div className="card-title display"><span className="icon-dot" style={{ background: meta.color }} />To-do</div>
        <span style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
          {view === "deadlines"
            ? <span className="card-tag">{openDeadlines.length} OPEN · {openDeadlines.filter((d) => d.due < today).length} LATE</span>
            : <span className="card-tag">{done}/{list.length} done</span>}
          {view !== "deadlines" && done > 0 && <button className="link-btn" onClick={() => setTodos((all) => all.filter((x) => !(x.done && x.scope === scope)))}>Clear done</button>}
        </span>
      </div>

      <div className="seg" role="tablist">
        {SCOPES.map((s) => {
          const n = todos.filter((t) => t.scope === s.id && !t.done).length;
          return (
            <button key={s.id} role="tab" aria-selected={view === s.id} className={`seg-btn ${view === s.id ? "active" : ""}`}
              style={{ ["--seg" as string]: s.color }} onClick={() => setView(s.id)}>
              {s.label} <span className="seg-count">{n}</span>
            </button>
          );
        })}
        <button role="tab" aria-selected={view === "deadlines"} className={`seg-btn ${view === "deadlines" ? "active" : ""}`}
          style={{ ["--seg" as string]: DEADLINE_COLOR }} onClick={() => setView("deadlines")}>
          Deadlines <span className="seg-count">{openDeadlines.length}</span>
        </button>
      </div>

      {view === "daily" && (
        <div className="daily-progress">
          <div className="dp-row"><span className="stat-label">TODAY&apos;S PROGRESS · ↻ = RESETS EACH MORNING</span><span className="mono t-green">{pct}%</span></div>
          <div className="progress big"><div className="green" style={{ width: `${pct}%` }} /></div>
        </div>
      )}

      <form className="todo-form" onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        const item: Todo = { id: uid(), text: text.trim(), done: false, scope };
        if (view === "deadlines") item.due = due;
        setTodos((t) => [item, ...t]);
        setText("");
      }}>
        <input className="field" placeholder={view === "deadlines" ? "Add a deadline…" : `Add a ${meta.label.toLowerCase()} task…`} value={text} onChange={(e) => setText(e.target.value)} />
        {view === "deadlines" && <input className="field due-input" type="date" value={due} min={today} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />}
        <button className="pill-btn solid" type="submit">Add</button>
      </form>
      {view === "deadlines" ? (
        <Deadlines items={deadlines} today={today} openFolder={openFolder}
          toggle={(d) => d.source === "todo"
            ? setTodos((all) => all.map((x) => x.id === d.id ? { ...x, done: !x.done } : x))
            : setFolders((all) => all.map((f) => f.id !== d.folderId ? f : { ...f, items: f.items.map((i) => i.id === d.id ? { ...i, done: !i.done } : i) }))}
          setDue={(d, v) => d.source === "todo"
            ? setTodos((all) => all.map((x) => x.id === d.id ? { ...x, due: v } : x))
            : setFolders((all) => all.map((f) => f.id !== d.folderId ? f : { ...f, items: f.items.map((i) => i.id === d.id ? { ...i, due: v } : i) }))} />
      ) : (
      <ul className="todo-list" key={scope}>
        {list.length === 0 && <li className="empty">Nothing here yet.</li>}
        {list.map((t, i) => (
          <li key={t.id} className={`todo ${t.done ? "done" : ""}`} style={{ animationDelay: `${i * 40}ms` }}>
            <button className={`check ${t.done ? "on" : ""}`} aria-label="Toggle"
              onClick={() => setTodos((all) => all.map((x) => x.id === t.id ? { ...x, done: !x.done } : x))}>
              {t.done && "✓"}
            </button>
            <input className="inline-edit todo-text" value={t.text} aria-label="Task"
              onChange={(e) => setTodos((all) => all.map((x) => x.id === t.id ? { ...x, text: e.target.value } : x))} />
            {t.scope === "daily" && (
              <button className={`repeat-btn ${t.repeats ? "on" : ""}`} aria-pressed={!!t.repeats}
                title={t.repeats ? "Repeats every day (resets each morning)" : "Make this repeat every day"} aria-label="Repeat daily"
                onClick={() => setTodos((all) => all.map((x) => x.id === t.id ? { ...x, repeats: !x.repeats } : x))}>↻</button>
            )}
            <DueButton due={t.due} onChange={(v) => setTodos((all) => all.map((x) => x.id === t.id ? { ...x, due: v } : x))} />
            <select className="scope-pick mono" value={t.scope} aria-label="Move to list"
              onChange={(e) => setTodos((all) => all.map((x) => x.id === t.id ? { ...x, scope: e.target.value as TodoScope } : x))}>
              {SCOPES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <button className="todo-del" aria-label="Delete" onClick={() => setTodos((all) => all.filter((x) => x.id !== t.id))}>×</button>
          </li>
        ))}
      </ul>
      )}
    </div>
  );
}

function Deadlines({ items, today, toggle, setDue, openFolder }: {
  items: ReturnType<typeof dueItems>; today: string;
  toggle: (d: ReturnType<typeof dueItems>[number]) => void;
  setDue: (d: ReturnType<typeof dueItems>[number], v: string | undefined) => void;
  openFolder: (id: string) => void;
}) {
  const week = dayKey(new Date(Date.now() + 7 * 864e5));
  const open = items.filter((d) => !d.done);
  const groups: [string, typeof items, string][] = [
    ["OVERDUE", open.filter((d) => d.due < today), "var(--red)"],
    ["TODAY", open.filter((d) => d.due === today), DEADLINE_COLOR],
    ["NEXT 7 DAYS", open.filter((d) => d.due > today && d.due <= week), "var(--blue-bright)"],
    ["LATER", open.filter((d) => d.due > week), "var(--purple)"],
    ["DONE", items.filter((d) => d.done), "var(--green)"],
  ];
  if (!items.length) return <div className="empty">No deadlines yet. Add one above, or give any task or folder task a due date with 📅.</div>;
  return (
    <div className="deadlines">
      {groups.map(([label, list, c]) => list.length > 0 && (
        <div key={label} className="dl-group" style={{ ["--c" as string]: c }}>
          <div className="agenda-date">{label} · {list.length}</div>
          <ul className="todo-list">
            {list.map((d, i) => (
              <li key={d.id} className={`todo deadline ${d.done ? "done" : ""}`} style={{ animationDelay: `${i * 40}ms`, ["--dc" as string]: d.color }}>
                <button className={`check ${d.done ? "on" : ""}`} aria-label="Toggle" onClick={() => toggle(d)}>{d.done && "✓"}</button>
                <span className="todo-text">{d.text}</span>
                {d.source === "folder" && <button className="dl-src mono" onClick={() => openFolder(d.folderId!)} title="Open folder">▣ {d.folderName}</button>}
                <span className={`dl-when mono ${d.due < today && !d.done ? "late" : ""}`}>{dueLabel(d.due, today)}</span>
                <DueButton due={d.due} onChange={(v) => setDue(d, v)} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
