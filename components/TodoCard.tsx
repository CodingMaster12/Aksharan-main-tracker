"use client";
import { useState } from "react";
import { Todo, TodoScope, uid } from "@/lib/types";

export const SCOPES: { id: TodoScope; label: string; hint: string; color: string }[] = [
  { id: "daily", label: "Daily", hint: "Today's tasks", color: "var(--green)" },
  { id: "weekly", label: "Weekly", hint: "This week", color: "var(--blue-bright)" },
  { id: "long", label: "Long-term", hint: "Bigger goals", color: "var(--purple)" },
];

export default function TodoCard({ todos, setTodos }: {
  todos: Todo[]; setTodos: (fn: (t: Todo[]) => Todo[]) => void;
}) {
  const [scope, setScope] = useState<TodoScope>("daily");
  const [text, setText] = useState("");
  const list = todos.filter((t) => t.scope === scope);
  const done = list.filter((t) => t.done).length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
  const meta = SCOPES.find((s) => s.id === scope)!;

  return (
    <div className="card">
      <div className="card-head">
        <div className="card-title display"><span className="icon-dot" style={{ background: meta.color }} />To-do</div>
        <span style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
          <span className="card-tag">{done}/{list.length} done</span>
          {done > 0 && <button className="link-btn" onClick={() => setTodos((all) => all.filter((x) => !(x.done && x.scope === scope)))}>Clear done</button>}
        </span>
      </div>

      <div className="seg" role="tablist">
        {SCOPES.map((s) => {
          const n = todos.filter((t) => t.scope === s.id && !t.done).length;
          return (
            <button key={s.id} role="tab" aria-selected={scope === s.id} className={`seg-btn ${scope === s.id ? "active" : ""}`}
              style={{ ["--seg" as string]: s.color }} onClick={() => setScope(s.id)}>
              {s.label} <span className="seg-count">{n}</span>
            </button>
          );
        })}
      </div>

      {scope === "daily" && (
        <div className="daily-progress">
          <div className="dp-row"><span className="stat-label">TODAY&apos;S PROGRESS · ↻ = RESETS EACH MORNING</span><span className="mono t-green">{pct}%</span></div>
          <div className="progress big"><div className="green" style={{ width: `${pct}%` }} /></div>
        </div>
      )}

      <form className="todo-form" onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setTodos((t) => [{ id: uid(), text: text.trim(), done: false, scope }, ...t]);
        setText("");
      }}>
        <input className="field" placeholder={`Add a ${meta.label.toLowerCase()} task…`} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="pill-btn solid" type="submit">Add</button>
      </form>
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
            <select className="scope-pick mono" value={t.scope} aria-label="Move to list"
              onChange={(e) => setTodos((all) => all.map((x) => x.id === t.id ? { ...x, scope: e.target.value as TodoScope } : x))}>
              {SCOPES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <button className="todo-del" aria-label="Delete" onClick={() => setTodos((all) => all.filter((x) => x.id !== t.id))}>×</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
