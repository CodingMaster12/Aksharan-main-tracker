"use client";
import { useEffect, useState } from "react";
import { dayKey } from "@/lib/useStoredState";
import { Appointment, CalEvent, DueItem, Repeat, eventsOn, occursOn, uid } from "@/lib/types";

const DOW = ["S", "M", "T", "W", "T", "F", "S"];
const COLORS = ["#3da2ff", "#9b6bff", "#22f08a", "#ff3d5e", "#ffb547"];
const REPEATS: { id: Repeat; label: string }[] = [
  { id: "none", label: "Once" }, { id: "daily", label: "Daily" }, { id: "weekly", label: "Weekly" }, { id: "monthly", label: "Monthly" },
];

export default function CalendarCard({ events, setEvents, appointments, selected, setSelected, due = [], kindColor }: {
  events: CalEvent[]; setEvents: (fn: (e: CalEvent[]) => CalEvent[]) => void;
  appointments: Appointment[]; selected: string; setSelected: (k: string) => void;
  due?: DueItem[]; kindColor: (kind: string) => string;
}) {
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  useEffect(() => {
    const d = new Date(selected + "T00:00");
    if (d.getMonth() !== cursor.getMonth() || d.getFullYear() !== cursor.getFullYear()) setCursor(new Date(d.getFullYear(), d.getMonth(), 1));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [repeat, setRepeat] = useState<Repeat>("none");
  const [open, setOpen] = useState<string | null>(null);
  const patch = (id: string, p: Partial<CalEvent>) => setEvents((all) => all.map((x) => (x.id === id ? { ...x, ...p } : x)));

  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const start = new Date(first); start.setDate(1 - first.getDay());
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const eventDays = new Set(days.map(dayKey).filter((k) => events.some((e) => occursOn(e, k))));
  const apptDays = new Set(appointments.map((a) => a.date));
  const dueDays = new Set(due.filter((d) => !d.done).map((d) => d.due));
  const dayDue = due.filter((d) => d.due === selected);
  const dayAppts = appointments.filter((a) => a.date === selected).sort((a, b) => a.time.localeCompare(b.time));
  const dayEvents = eventsOn(events, selected).sort((a, b) => a.time.localeCompare(b.time));
  const selDate = new Date(selected + "T00:00");

  const add = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!title.trim()) return;
    setEvents((e) => [...e, { id: uid(), date: selected, time, title: title.trim(), color: COLORS[e.length % 3], repeat }]);
    setTitle(""); setTime(""); setRepeat("none");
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
              eventDays.has(k) && "has-event", apptDays.has(k) && "has-appt", dueDays.has(k) && "has-due"].filter(Boolean).join(" ");
            return <button key={k} className={cls} onClick={() => { setSelected(k); if (d.getMonth() !== cursor.getMonth()) setCursor(new Date(d.getFullYear(), d.getMonth(), 1)); }}>{d.getDate()}</button>;
          })}
        </div>
        <div className="agenda">
          <div className="agenda-date">{selDate.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</div>
          {dayEvents.length === 0 && dayAppts.length === 0 && dayDue.length === 0 && <div className="empty">Nothing scheduled. Enjoy the space.</div>}
          {dayAppts.map((a) => (
            <div className="event" key={a.id}>
              <div className="event-bar" style={{ background: kindColor(a.kind), boxShadow: `0 0 8px ${kindColor(a.kind)}` }} />
              <div><div className="event-title">{a.title}</div><div className="event-time">{a.time || "Any time"} · {a.kind.toUpperCase()} APPOINTMENT</div></div>
              <span />
            </div>
          ))}
          {dayDue.map((d) => (
            <div className={`event due-event ${d.done ? "is-done" : ""}`} key={"due" + d.id}>
              <div className="event-bar" style={{ background: "#ffb547", boxShadow: "0 0 8px #ffb547" }} />
              <div><div className="event-title">{d.done ? "✓ " : ""}{d.text}</div><div className="event-time">DUE{d.folderName ? ` · ${d.folderName.toUpperCase()}` : " · TO-DO"}</div></div>
              <span />
            </div>
          ))}
          {dayEvents.map((e) => {
            const src = events.find((x) => x.id === e.id)!;
            const isOpen = open === e.id;
            const rep = src.repeat && src.repeat !== "none";
            return (
              <div className={`event ${isOpen ? "open" : ""}`} key={e.id}>
                <div className="event-bar" style={{ background: e.color, boxShadow: `0 0 8px ${e.color}` }} />
                <div style={{ minWidth: 0 }}>
                  <input className="inline-edit event-title" value={e.title} aria-label="Event title" onChange={(ev) => patch(e.id, { title: ev.target.value })} />
                  <button className="event-time event-toggle" onClick={() => setOpen(isOpen ? null : e.id)} aria-expanded={isOpen}>
                    {e.time || "All day"}{rep ? ` · ↻ ${src.repeat}` : ""} · {isOpen ? "close" : "edit"}
                  </button>
                  {isOpen && (
                    <div className="event-editor">
                      <label className="mono">TIME<input className="field compact" type="time" value={src.time} onChange={(ev) => patch(e.id, { time: ev.target.value })} /></label>
                      <label className="mono">DATE<input className="field compact" type="date" value={src.date} onChange={(ev) => ev.target.value && patch(e.id, { date: ev.target.value })} /></label>
                      <label className="mono">REPEAT
                        <select className="field compact" value={src.repeat ?? "none"} onChange={(ev) => patch(e.id, { repeat: ev.target.value as Repeat })}>
                          {REPEATS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                        </select>
                      </label>
                      <div className="chip-row">{COLORS.map((c) => <button key={c} aria-label="Event colour" className={`swatch ${src.color === c ? "on" : ""}`} style={{ background: c }} onClick={() => patch(e.id, { color: c })} />)}</div>
                      {src.time === "" ? null : <button className="link-btn" onClick={() => patch(e.id, { time: "" })}>Make all-day</button>}
                    </div>
                  )}
                </div>
                <button className="todo-del" style={{ opacity: 0.7 }} aria-label={rep ? "Remove repeating event" : "Remove event"} title={rep ? "Removes every repeat" : "Remove"}
                  onClick={() => setEvents((all) => all.filter((x) => x.id !== e.id))}>×</button>
              </div>
            );
          })}
          <form onSubmit={add} className="event-add">
            <input className="field event-add-title" placeholder="Add event…" value={title} onChange={(e) => setTitle(e.target.value)} />
            <input className="field" type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time" />
            <select className="field" value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)} aria-label="Repeat">
              {REPEATS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
            <button className="pill-btn solid" type="submit">Add</button>
          </form>
        </div>
      </div>
    </div>
  );
}
