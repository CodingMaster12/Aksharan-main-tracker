"use client";
import { useEffect, useState } from "react";
import { dayKey } from "@/lib/useStoredState";
import { Appointment, ApptKind, CustomOption, uid } from "@/lib/types";
import { BASE_APPT, apptKinds, kindColor } from "@/lib/options";
import AddOption from "./AddOption";
const fmtTime = (t: string) => {
  if (!t) return "Any time";
  const [h, m] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
};
export function countdown(a: Appointment, now: Date) {
  const at = new Date(`${a.date}T${a.time || "00:00"}`);
  const mins = Math.round((at.getTime() - now.getTime()) / 60000);
  if (mins < 0) return a.date === dayKey(now) ? "Earlier today" : "Past";
  if (mins < 60) return `in ${mins} min`;
  if (mins < 24 * 60) return `in ${Math.round(mins / 60)} h`;
  const days = Math.round(mins / 1440);
  return `in ${days} day${days === 1 ? "" : "s"}`;
}

export default function AppointmentsView({ appointments, setAppointments, options, setOptions }: {
  appointments: Appointment[]; setAppointments: (fn: (a: Appointment[]) => Appointment[]) => void;
  options: CustomOption[]; setOptions: (fn: (o: CustomOption[]) => CustomOption[]) => void;
}) {
  const KIND_COLOR = apptKinds(options);
  const KINDS = Object.keys(KIND_COLOR);
  const color = (k: string) => kindColor(KIND_COLOR, k);
  const [now, setNow] = useState(new Date());
  const [showPast, setShowPast] = useState(false);
  const [draft, setDraft] = useState({ title: "", date: dayKey(new Date()), time: "", location: "", kind: "Personal" as ApptKind, notes: "" });
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(t); }, []);

  const today = dayKey(now);
  const weekEnd = dayKey(new Date(now.getTime() + 7 * 864e5));
  const sorted = [...appointments].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const upcoming = sorted.filter((a) => a.date >= today);
  const past = sorted.filter((a) => a.date < today).reverse();
  const groups: [string, Appointment[]][] = [
    ["TODAY", upcoming.filter((a) => a.date === today)],
    ["NEXT 7 DAYS", upcoming.filter((a) => a.date > today && a.date <= weekEnd)],
    ["LATER", upcoming.filter((a) => a.date > weekEnd)],
  ];
  const next = upcoming.find((a) => new Date(`${a.date}T${a.time || "23:59"}`) >= now);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.date) return;
    setAppointments((a) => [...a, { id: uid(), ...draft, title: draft.title.trim() }]);
    setDraft({ ...draft, title: "", time: "", location: "", notes: "" });
  };
  const remove = (id: string) => setAppointments((all) => all.filter((x) => x.id !== id));

  // A plain render function (not a component) so rows aren't remounted on every render.
  const card = (a: Appointment) => {
    const d = new Date(a.date + "T00:00");
    return (
      <div className="appt" key={a.id} style={{ ["--c" as string]: color(a.kind) }}>
        <div className="appt-date">
          <span className="mono">{d.toLocaleDateString(undefined, { month: "short" }).toUpperCase()}</span>
          <b className="display">{d.getDate()}</b>
          <span className="mono">{d.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase()}</span>
        </div>
        <div className="appt-body">
          <div className="appt-title">{a.title}</div>
          <div className="folder-meta">{fmtTime(a.time)}{a.location && ` · ${a.location}`}</div>
          {a.notes && <div className="appt-notes">{a.notes}</div>}
        </div>
        <div className="appt-right">
          <span className="status" style={{ background: `color-mix(in srgb, ${color(a.kind)} 16%, transparent)`, color: color(a.kind) }}>{a.kind}</span>
          <span className="mono appt-count">{countdown(a, now)}</span>
          <button className="link-btn danger" onClick={() => remove(a.id)}>Remove</button>
        </div>
      </div>
    );
  };

  return (
    <div className="grid">
      <section className="card c-8">
        <div className="card-head">
          <div className="card-title display"><span className="icon-dot" style={{ background: "var(--red)" }} />Upcoming</div>
          <span className="card-tag">{upcoming.length} SCHEDULED</span>
        </div>
        {upcoming.length === 0 && <div className="empty">No upcoming appointments.</div>}
        {groups.map(([label, list]) => list.length > 0 && (
          <div key={label} className="appt-group">
            <div className="agenda-date">{label}</div>
            {list.map(card)}
          </div>
        ))}
        {past.length > 0 && (
          <div className="appt-group">
            <button className="link-btn" onClick={() => setShowPast((s) => !s)}>{showPast ? "Hide" : "Show"} past appointments ({past.length})</button>
            {showPast && <div style={{ opacity: 0.6, marginTop: "0.6rem" }}>{past.map(card)}</div>}
          </div>
        )}
      </section>

      <div className="c-4 stack">
        <section className="card next-appt">
          <div className="stat-label">NEXT APPOINTMENT</div>
          {next ? (
            <>
              <div className="display next-title">{next.title}</div>
              <div className="next-count display t-red">{countdown(next, now)}</div>
              <div className="folder-meta">{new Date(next.date + "T00:00").toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })} · {fmtTime(next.time)}</div>
              {next.location && <div className="folder-meta">{next.location}</div>}
            </>
          ) : <div className="empty">Nothing coming up.</div>}
        </section>

        <form className="card add-appt" onSubmit={add}>
          <div className="card-title display" style={{ marginBottom: "0.9rem" }}><span className="icon-dot" style={{ background: "var(--blue-bright)" }} />New appointment</div>
          <input className="field compact" placeholder="What is it?" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input className="field compact" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
            <input className="field compact" type="time" value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} />
          </div>
          <input className="field compact" placeholder="Where? (optional)" value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
          <div className="chip-row">
            {KINDS.map((k) => {
              const custom = options.find((o) => o.list === "appointment" && o.label === k && !BASE_APPT[k]);
              return (
                <span key={k} className="chip-wrap">
                  <button type="button" className={`filter-chip ${draft.kind === k ? "active" : ""}`} style={{ ["--c" as string]: color(k) }} onClick={() => setDraft({ ...draft, kind: k })}>{k}</button>
                  {custom && <button type="button" className="chip-x" aria-label={`Remove ${k} type`} title="Remove this type (appointments keep it)"
                    onClick={() => { setOptions((all) => all.filter((o) => o.id !== custom.id)); if (draft.kind === k) setDraft({ ...draft, kind: "Personal" }); }}>×</button>}
                </span>
              );
            })}
            <AddOption label="Add your own type" existing={KINDS}
              onAdd={(label, c) => { setOptions((all) => [...all, { id: uid(), list: "appointment", label, color: c }]); setDraft({ ...draft, kind: label }); }} />
          </div>
          <input className="field compact" placeholder="Notes (optional)" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
          <button className="pill-btn solid" type="submit">Add appointment</button>
        </form>
      </div>
    </div>
  );
}
