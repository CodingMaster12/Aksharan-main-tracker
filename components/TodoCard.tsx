"use client";
import { useState } from "react";
import { Todo, uid } from "@/lib/types";

export default function TodoCard({ todos, setTodos }: {
  todos: Todo[]; setTodos: (fn: (t: Todo[]) => Todo[]) => void;
}) {
  const [text, setText] = useState("");
  const done = todos.filter((t) => t.done).length;
  const pct = todos.length ? Math.round((done / todos.length) * 100) : 0;

  return (
    <div className="card span-4">
      <div className="card-head">
        <div className="card-title display"><span className="icon-dot" style={{ background: "var(--coral)" }} />To-do</div>
        <span style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
          <span className="card-tag">{done}/{todos.length} done</span>
          {done > 0 && <button className="link-btn" onClick={() => setTodos((all) => all.filter((x) => !x.done))}>Clear done</button>}
        </span>
      </div>
      <div className="progress" style={{ marginBottom: "1rem" }}><div style={{ width: `${pct}%` }} /></div>
      <form className="todo-form" onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setTodos((t) => [{ id: uid(), text: text.trim(), done: false }, ...t]);
        setText("");
      }}>
        <input className="field" placeholder="What needs doing?" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="pill-btn coral" type="submit">Add</button>
      </form>
      <ul className="todo-list">
        {todos.length === 0 && <li className="empty">All clear.</li>}
        {todos.map((t) => (
          <li key={t.id} className={`todo ${t.done ? "done" : ""}`}>
            <button className={`check ${t.done ? "on" : ""}`} aria-label="Toggle"
              onClick={() => setTodos((all) => all.map((x) => x.id === t.id ? { ...x, done: !x.done } : x))}>
              {t.done && "✓"}
            </button>
            <input className="inline-edit todo-text" value={t.text} aria-label="Task"
              onChange={(e) => setTodos((all) => all.map((x) => x.id === t.id ? { ...x, text: e.target.value } : x))} />
            <button className="todo-del" aria-label="Delete" onClick={() => setTodos((all) => all.filter((x) => x.id !== t.id))}>×</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
