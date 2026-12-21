"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Appointment, CalEvent, Folder, Habit, Project, Todo } from "@/lib/types";

type Hit = { key: string; kind: string; title: string; sub: string; color: string; tab: string; day?: string };

/** ⌘K search across every section. */
export default function SearchPalette({ open, setOpen, todos, events, appointments, habits, projects, folders, onPick }: {
  open: boolean; setOpen: (o: boolean) => void;
  todos: Todo[]; events: CalEvent[]; appointments: Appointment[]; habits: Habit[]; projects: Project[]; folders: Folder[];
  onPick: (tab: string, day?: string) => void;
}) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(!open); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);
  useEffect(() => { if (open) { setQ(""); setSel(0); setTimeout(() => input.current?.focus(), 30); } }, [open]);

  const hits = useMemo<Hit[]>(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const m = (...t: (string | undefined)[]) => t.some((x) => x?.toLowerCase().includes(s));
    const day = (k: string) => new Date(k + "T00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    return [
      ...todos.filter((t) => m(t.text)).map((t) => ({ key: "t" + t.id, kind: "TO-DO", title: t.text, sub: `${t.scope === "long" ? "Long-term" : t.scope[0].toUpperCase() + t.scope.slice(1)}${t.done ? " · done" : ""}`, color: "#22f08a", tab: "tasks" })),
      ...events.filter((e) => m(e.title)).map((e) => ({ key: "e" + e.id, kind: "EVENT", title: e.title, sub: `${day(e.date)}${e.time ? " · " + e.time : ""}${e.repeat && e.repeat !== "none" ? " · ↻ " + e.repeat : ""}`, color: e.color, tab: "calendar", day: e.date })),
      ...appointments.filter((a) => m(a.title, a.location, a.notes)).map((a) => ({ key: "a" + a.id, kind: "APPOINTMENT", title: a.title, sub: `${day(a.date)}${a.time ? " · " + a.time : ""}${a.location ? " · " + a.location : ""}`, color: "#ff3d5e", tab: "appointments" })),
      ...habits.filter((h) => m(h.name)).map((h) => ({ key: "h" + h.id, kind: "HABIT", title: h.name, sub: `${h.log.length} days logged`, color: "#3da2ff", tab: "habits" })),
      ...projects.filter((p) => m(p.name, p.description, p.url)).map((p) => ({ key: "p" + p.id, kind: "PROJECT", title: p.name, sub: p.description || p.url, color: "#9b6bff", tab: "projects" })),
      ...folders.flatMap((f) => [
        ...(m(f.name, f.notes) ? [{ key: "f" + f.id, kind: "FOLDER", title: f.name, sub: f.status, color: f.color, tab: `folder/${f.id}` }] : []),
        ...f.items.filter((i) => m(i.text)).map((i) => ({ key: "fi" + i.id + f.id, kind: "FOLDER ITEM", title: i.text, sub: `in ${f.name}`, color: f.color, tab: `folder/${f.id}` })),
        ...(f.journal ?? []).filter((j) => m(j.text)).map((j) => ({ key: "fj" + j.id + f.id, kind: "JOURNAL", title: j.text.slice(0, 80), sub: `${f.name} · ${j.date}`, color: f.color, tab: `folder/${f.id}` })),
        ...(f.links ?? []).filter((l) => m(l.label, l.url)).map((l) => ({ key: "fl" + l.id + f.id, kind: "LINK", title: l.label || l.url, sub: `in ${f.name}`, color: f.color, tab: `folder/${f.id}` })),
      ]),
    ].slice(0, 30);
  }, [q, todos, events, appointments, habits, projects, folders]);

  if (!open) return null;
  const pick = (h: Hit) => { onPick(h.tab, h.day); setOpen(false); };
  return (
    <div className="search-backdrop" onClick={() => setOpen(false)}>
      <div className="search-box" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Search">
        <div className="search-input-row">
          <span className="mono search-glyph">⌕</span>
          <input ref={input} className="search-input" placeholder="Search tasks, events, appointments, projects, folders…" value={q}
            onChange={(e) => { setQ(e.target.value); setSel(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              if (e.key === "Enter" && hits[sel]) pick(hits[sel]);
            }} />
          <kbd className="mono">ESC</kbd>
        </div>
        <ul className="search-results">
          {q && hits.length === 0 && <li className="empty" style={{ padding: "1rem" }}>Nothing matches “{q}”.</li>}
          {!q && <li className="empty" style={{ padding: "1rem" }}>Start typing. ↑ ↓ to move, Enter to open.</li>}
          {hits.map((h, i) => (
            <li key={h.key}>
              <button className={`search-hit ${i === sel ? "sel" : ""}`} onMouseEnter={() => setSel(i)} onClick={() => pick(h)} style={{ ["--c" as string]: h.color }}>
                <span className="search-kind mono">{h.kind}</span>
                <span className="search-title">{h.title}</span>
                <span className="search-sub">{h.sub}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
