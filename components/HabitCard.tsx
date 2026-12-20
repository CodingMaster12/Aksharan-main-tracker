"use client";
import { useState } from "react";
import { dayKey } from "@/lib/useStoredState";
import { Habit, uid } from "@/lib/types";

function streak(log: string[]) {
  const set = new Set(log); let n = 0; const d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (set.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export default function HabitCard({ habits, setHabits }: {
  habits: Habit[]; setHabits: (fn: (h: Habit[]) => Habit[]) => void;
}) {
  const [name, setName] = useState("");
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  const todayK = dayKey(new Date());

  const toggle = (id: string, k: string) => setHabits((all) => all.map((h) => h.id !== id ? h :
    { ...h, log: h.log.includes(k) ? h.log.filter((x) => x !== k) : [...h.log, k] }));

  return (
    <div className="card span-7" id="habits">
      <div className="card-head">
        <div className="card-title display"><span className="icon-dot" style={{ background: "var(--purple)" }} />Habit tracker</div>
        <span className="card-tag">Last 7 days</span>
      </div>
      <div className="habit-head">
        <span>Habit</span>
        {week.map((d) => <span key={dayKey(d)}>{d.toLocaleDateString(undefined, { weekday: "narrow" })}</span>)}
        <span style={{ textAlign: "right" }}>Streak</span>
        <span />
      </div>
      {habits.length === 0 && <div className="empty">Add a habit to start tracking.</div>}
      {habits.map((h) => (
        <div className="habit-row" key={h.id}>
          <input className="inline-edit habit-name" value={h.name} aria-label="Habit name"
            onChange={(e) => setHabits((all) => all.map((x) => x.id === h.id ? { ...x, name: e.target.value } : x))} />
          {week.map((d) => {
            const k = dayKey(d); const on = h.log.includes(k);
            return <button key={k} aria-label={`${h.name} ${k}`} className={`habit-cell ${on ? "on" : ""} ${k === todayK ? "today" : ""}`} onClick={() => toggle(h.id, k)} />;
          })}
          <span className="streak">{streak(h.log)}🔥</span>
          <button className="todo-del habit-del" aria-label={`Delete ${h.name}`} onClick={() => setHabits((all) => all.filter((x) => x.id !== h.id))}>×</button>
        </div>
      ))}
      <form onSubmit={(e) => {
        e.preventDefault(); if (!name.trim()) return;
        setHabits((h) => [...h, { id: uid(), name: name.trim(), log: [] }]); setName("");
      }} style={{ marginTop: "1rem" }}>
        <input className="field" placeholder="+ New habit" value={name} onChange={(e) => setName(e.target.value)} />
      </form>
    </div>
  );
}
