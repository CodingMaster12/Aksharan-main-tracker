"use client";
import { useState } from "react";
import { dayKey } from "@/lib/useStoredState";
import { CalEvent, uid } from "@/lib/types";

const DOW = ["S", "M", "T", "W", "T", "F", "S"];
const COLORS = ["#3da2ff", "#9b6bff", "#22f08a"];

export default function CalendarCard({ events, setEvents }: {
  events: CalEvent[]; setEvents: (fn: (e: CalEvent[]) => CalEvent[]) => void;
}) {
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(dayKey(today));
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");

  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const start = new Date(first); start.setDate(1 - first.getDay());
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const eventDays = new Set(events.map((e) => e.date));
  const dayEvents = events.filter((e) => e.date === selected).sort((a, b) => a.time.localeCompare(b.time));
  const selDate = new Date(selected + "T00:00");

  const add = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!title.trim()) return;
    setEvents((e) => [...e, { id: uid(), date: selected, time, title: title.trim(), color: COLORS[e.length % 3] }]);
    setTitle(""); setTime("");
  };

  return (
    <div className="card" id="calendar">
      <div className="card-head">
        <div className="card-title display"><span className="icon-dot" style={{ background: "var(--blue-bright)" }} />Calendar</div>
        <div className="cal-nav">
          <button aria-label="Previous month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>‹</button>
          <span className="cal-month" style={{ minWidth: 130, textAlign: "center" }}>
            {cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          </span>
          <button aria-label="Next month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>›</button>
        </div>
      </div>
      <div className="cal-layout">
        <div className="cal-grid">
          {DOW.map((d, i) => <div key={i} className="cal-dow">{d}</div>)}
          {days.map((d) => {
            const k = dayKey(d);
            const cls = ["cal-day",
              d.getMonth() !== cursor.getMonth() && "dim",
              k === dayKey(today) && "today",
              k === selected && "selected",
              eventDays.has(k) && "has-event"].filter(Boolean).join(" ");
            return <button key={k} className={cls} onClick={() => setSelected(k)}>{d.getDate()}</button>;
          })}
        </div>
        <div className="agenda">
          <div className="agenda-date">{selDate.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</div>
          {dayEvents.length === 0 && <div className="empty">Nothing scheduled. Enjoy the space.</div>}
          {dayEvents.map((e) => (
            <div className="event" key={e.id}>
              <div className="event-bar" style={{ background: e.color, boxShadow: `0 0 8px ${e.color}` }} />
              <div>
                <input className="inline-edit event-title" value={e.title} aria-label="Event title"
                  onChange={(ev) => setEvents((all) => all.map((x) => x.id === e.id ? { ...x, title: ev.target.value } : x))} />
                <div className="event-time">{e.time || "All day"}</div>
              </div>
              <button className="todo-del" style={{ opacity: 0.7 }} aria-label="Remove event"
                onClick={() => setEvents((all) => all.filter((x) => x.id !== e.id))}>×</button>
            </div>
          ))}
          <form onSubmit={add} style={{ display: "flex", gap: "0.5rem", marginTop: "auto" }}>
            <input className="field" placeholder="Add event…" value={title} onChange={(e) => setTitle(e.target.value)} />
            <input className="field" type="time" value={time} onChange={(e) => setTime(e.target.value)} style={{ width: 120 }} />
          </form>
        </div>
      </div>
    </div>
  );
}
