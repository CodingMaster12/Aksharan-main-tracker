"use client";
import { useEffect, useRef } from "react";
import { dayKey } from "@/lib/useStoredState";
import { Appointment, CalEvent, Habit, Todo } from "@/lib/types";

type Item = { id: string; time: string; title: string; color: string; kind: string; sub?: string };
const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 6 AM – 11 PM

const hourLabel = (h: number) => new Date(2000, 0, 1, h).toLocaleTimeString(undefined, { hour: "numeric" });
const shift = (k: string, n: number) => { const d = new Date(k + "T00:00"); d.setDate(d.getDate() + n); return dayKey(d); };

export default function DayBreakdown({ date, setDate, events, appointments, todos, habits, setHabits }: {
  date: string; setDate: (k: string) => void;
  events: CalEvent[]; appointments: Appointment[]; todos: Todo[]; habits: Habit[];
  setHabits: (fn: (h: Habit[]) => Habit[]) => void;
}) {
  const today = dayKey(new Date());
  const scroller = useRef<HTMLDivElement>(null);
  const d = new Date(date + "T00:00");

  const items: Item[] = [
    ...events.filter((e) => e.date === date).map((e) => ({ id: e.id, time: e.time, title: e.title, color: e.color, kind: "EVENT" })),
    ...appointments.filter((a) => a.date === date).map((a) => ({ id: a.id, time: a.time, title: a.title, color: "#ff3d5e", kind: "APPOINTMENT", sub: a.location })),
  ].sort((a, b) => a.time.localeCompare(b.time));
  const allDay = items.filter((i) => !i.time);
  const timed = items.filter((i) => i.time);
  const early = timed.filter((i) => Number(i.time.slice(0, 2)) < 6);
  const nowH = new Date().getHours();
  const tasks = date === today ? todos.filter((t) => t.scope === "daily") : [];

  useEffect(() => {
    const el = scroller.current; if (!el) return;
    const target = date === today ? Math.max(nowH, 6) : Number(timed[0]?.time.slice(0, 2) ?? 8);
    const row = el.querySelector<HTMLElement>(`[data-h="${Math.max(6, Math.min(23, target)) }"]`);
    if (row) el.scrollTo({ top: row.offsetTop - el.offsetTop - 8, behavior: "smooth" });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const strip = Array.from({ length: 7 }, (_, i) => shift(date, i - 3));

  return (
    <div className="card">
      <div className="card-head" style={{ flexWrap: "wrap" }}>
        <div className="card-title display"><span className="icon-dot" style={{ background: "var(--green)" }} />Day breakdown</div>
        <div className="cal-nav">
          <button aria-label="Previous day" onClick={() => setDate(shift(date, -1))}>‹</button>
          <button className="ghost-btn" onClick={() => setDate(today)} disabled={date === today}>Today</button>
          <button aria-label="Next day" onClick={() => setDate(shift(date, 1))}>›</button>
        </div>
      </div>

      <div className="day-strip">
        {strip.map((k) => {
          const dd = new Date(k + "T00:00");
          const n = events.filter((e) => e.date === k).length + appointments.filter((a) => a.date === k).length;
          return (
            <button key={k} className={`day-chip ${k === date ? "active" : ""} ${k === today ? "is-today" : ""}`} onClick={() => setDate(k)}>
              <span className="mono">{dd.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase()}</span>
              <b className="display">{dd.getDate()}</b>
              <span className="chip-dots">{Array.from({ length: Math.min(n, 4) }, (_, i) => <i key={i} />)}</span>
            </button>
          );
        })}
      </div>

      <div className="breakdown">
        <div>
          <div className="agenda-date" style={{ marginBottom: "0.6rem" }}>
            {d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })} · {items.length} item{items.length === 1 ? "" : "s"}
          </div>
          {(allDay.length > 0 || early.length > 0) && (
            <div className="allday">
              {[...allDay, ...early].map((i) => (
                <div className="tl-item" key={i.id} style={{ ["--c" as string]: i.color }}>
                  <span className="tl-kind mono">{i.time || "ALL DAY"} · {i.kind}</span>{i.title}
                </div>
              ))}
            </div>
          )}
          <div className="timeline" ref={scroller}>
            {HOURS.map((h) => {
              const here = timed.filter((i) => Number(i.time.slice(0, 2)) === h);
              const isNow = date === today && h === nowH;
              return (
                <div className={`tl-row ${isNow ? "now" : ""}`} key={h} data-h={h}>
                  <span className="tl-hour mono">{hourLabel(h)}</span>
                  <div className="tl-slot">
                    {isNow && <span className="now-tag mono">NOW</span>}
                    {here.map((i) => (
                      <div className="tl-item" key={i.id} style={{ ["--c" as string]: i.color }}>
                        <span className="tl-kind mono">{i.time} · {i.kind}</span>
                        {i.title}{i.sub && <span className="tl-sub"> — {i.sub}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="day-side">
          <div className="stat-label" style={{ marginBottom: "0.5rem" }}>HABITS FOR THIS DAY</div>
          <ul className="mini-list">
            {habits.map((h) => {
              const on = h.log.includes(date);
              return (
                <li className="mini-row" key={h.id}>
                  <button className={`check ${on ? "on" : ""}`} aria-label={`Log ${h.name}`} disabled={date > today}
                    onClick={() => setHabits((all) => all.map((x) => x.id !== h.id ? x : { ...x, log: on ? x.log.filter((k) => k !== date) : [...x.log, date] }))}>{on && "✓"}</button>
                  {h.name}
                </li>
              );
            })}
          </ul>
          <div className="stat-label" style={{ margin: "1.1rem 0 0.5rem" }}>DAILY TASKS</div>
          {date !== today ? <div className="empty">Daily tasks show on today&apos;s breakdown.</div> : (
            <ul className="mini-list">
              {tasks.map((t) => (
                <li className={`mini-row ${t.done ? "struck" : ""}`} key={t.id}>
                  <span className={`check ${t.done ? "on" : ""}`}>{t.done && "✓"}</span>{t.text}
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
