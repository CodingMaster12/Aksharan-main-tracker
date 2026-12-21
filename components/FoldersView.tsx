"use client";
import { Fragment, useState } from "react";
import { dayKey } from "@/lib/useStoredState";
import { Folder, FolderStatus, Todo, dueLabel, uid } from "@/lib/types";
import DueButton from "./DueButton";

export const STATUSES: FolderStatus[] = ["Active", "Urgent", "Ongoing", "Paused", "Done"];
export const STATUS_CLASS: Record<FolderStatus, string> = { Active: "", Urgent: "warn", Ongoing: "calm", Paused: "muted", Done: "good" };
const COLORS = ["#3da2ff", "#9b6bff", "#ff3d5e", "#22f08a", "#ffb547", "#2ee6e6"];
const pct = (f: Folder) => (f.items.length ? Math.round((f.items.filter((i) => i.done).length / f.items.length) * 100) : 0);
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : `https://${u}`);
const host = (u: string) => { try { return new URL(safeUrl(u)).host.replace(/^www\./, ""); } catch { return u; } };
const fmtDay = (k: string) => new Date(k + "T00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

const n = (c: number, one: string, many: string) => `${c} ${c === 1 ? one : many}`;
type SetFolders = (fn: (f: Folder[]) => Folder[]) => void;

/** Text with any web links made clickable. */
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)]+|www\.[^\s)]+)/g);
  return <>{parts.map((p, i) => i % 2
    ? <a key={i} href={safeUrl(p)} target="_blank" rel="noopener noreferrer" className="inline-link">{p}</a>
    : <Fragment key={i}>{p}</Fragment>)}</>;
}

function Ring({ value, color, size = 64 }: { value: number; color: string; size?: number }) {
  const r = size / 2 - 5, c = 2 * Math.PI * r;
  return (
    <svg className="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`${value}% complete`}>
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" />
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-fill" style={{ stroke: color, strokeDasharray: c, strokeDashoffset: c * (1 - value / 100) }} />
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" className="ring-text">{value}%</text>
    </svg>
  );
}

/** The Folders page: a big grid of folder cards. Each opens into its own page. */
export default function FoldersView({ folders, setFolders, open }: { folders: Folder[]; setFolders: SetFolders; open: (id: string) => void }) {
  const [name, setName] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "done">("active");
  const today = dayKey(new Date());
  const week = dayKey(new Date(Date.now() + 7 * 864e5));
  const openTasks = folders.flatMap((f) => f.items.filter((i) => !i.done));
  const dueSoon = openTasks.filter((i) => i.due && i.due <= week);
  const shown = folders.filter((f) => filter === "all" || (filter === "done" ? f.status === "Done" : f.status !== "Done"));

  return (
    <div className="grid">
      <section className="card c-12 folders-hero">
        <div>
          <div className="eyebrow">FOLDERS // EVERYTHING GOING ON IN YOUR LIFE</div>
          <h2 className="display grad-text folders-title">Your folders</h2>
          <div className="folders-stats">
            <div><b className="display">{folders.filter((f) => f.status !== "Done").length}</b><span className="mono">ACTIVE</span></div>
            <div><b className="display">{openTasks.length}</b><span className="mono">OPEN TASKS</span></div>
            <div><b className="display t-amber">{dueSoon.length}</b><span className="mono">DUE THIS WEEK</span></div>
            <div><b className="display">{folders.reduce((n, f) => n + (f.journal?.length ?? 0), 0)}</b><span className="mono">JOURNAL ENTRIES</span></div>
          </div>
        </div>
        <form className="new-folder" onSubmit={(e) => {
          e.preventDefault(); if (!name.trim()) return;
          const id = uid();
          setFolders((f) => [...f, { id, name: name.trim(), status: "Active", color: COLORS[f.length % COLORS.length], notes: "", items: [], journal: [], links: [] }]);
          setName(""); open(id);
        }}>
          <input className="field" placeholder="Name a new folder…" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="pill-btn solid" type="submit">Create folder</button>
        </form>
      </section>

      <div className="c-12 chip-row">
        {(["active", "all", "done"] as const).map((f) => (
          <button key={f} className={`filter-chip ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>{f === "active" ? "In progress" : f === "all" ? "All" : "Done"}</button>
        ))}
      </div>

      <div className="c-12 folder-grid">
        {shown.length === 0 && <div className="empty card">No folders here yet. Create one above for anything going on in your life.</div>}
        {shown.map((f, i) => {
          const next = f.items.filter((x) => !x.done && x.due).sort((a, b) => a.due!.localeCompare(b.due!))[0];
          const open_ = f.items.filter((x) => !x.done).length;
          return (
            <button key={f.id} className="folder-tile" style={{ ["--c" as string]: f.color, animationDelay: `${i * 60}ms` }} onClick={() => open(f.id)}>
              <span className="ft-glow" aria-hidden />
              <span className="ft-tab" aria-hidden />
              <span className="ft-top">
                <span className={`status ${STATUS_CLASS[f.status]}`}>{f.status}</span>
                <Ring value={pct(f)} color={f.color} size={58} />
              </span>
              <span className="ft-name display">{f.name}</span>
              <span className="ft-meta mono">{open_} OPEN · {f.items.length - open_} DONE · {n(f.journal?.length ?? 0, "ENTRY", "ENTRIES")} · {n(f.links?.length ?? 0, "LINK", "LINKS")}</span>
              <span className={`ft-next ${next && next.due! < today ? "late" : ""}`}>
                {next ? <>Next: {next.text} <b className="mono">{dueLabel(next.due!, today)}</b></> : f.notes ? f.notes.slice(0, 90) : "No due dates yet."}
              </span>
              <span className="ft-open mono">OPEN FOLDER →</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** One folder, as a full page: tasks with due dates, journal, links and notes. */
export function FolderPage({ folder, setFolders, setTodos, back }: {
  folder: Folder; setFolders: SetFolders; setTodos: (fn: (t: Todo[]) => Todo[]) => void; back: () => void;
}) {
  const today = dayKey(new Date());
  const [task, setTask] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [entry, setEntry] = useState("");
  const [entryDate, setEntryDate] = useState(today);
  const [editing, setEditing] = useState<string | null>(null);
  const [link, setLink] = useState({ label: "", url: "" });
  const [confirmDel, setConfirmDel] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  const patch = (p: Partial<Folder>) => setFolders((all) => all.map((f) => (f.id === folder.id ? { ...f, ...p } : f)));
  const items = (fn: (i: Folder["items"]) => Folder["items"]) => setFolders((all) => all.map((f) => (f.id === folder.id ? { ...f, items: fn(f.items) } : f)));
  const journal = folder.journal ?? [];
  const links = folder.links ?? [];
  const sorted = [...folder.items].sort((a, b) => Number(a.done) - Number(b.done) || (a.due ?? "9999").localeCompare(b.due ?? "9999"));

  return (
    <div className="grid folder-page" style={{ ["--c" as string]: folder.color }}>
      <section className="card c-12 fp-banner">
        <span className="fp-banner-glow" aria-hidden />
        <div className="fp-head">
          <button className="ghost-btn" onClick={back}>← All folders</button>
          <span className="mono fp-crumb">FOLDER // {folder.status.toUpperCase()}</span>
        </div>
        <div className="fp-title-row">
          <div className="fp-icon" aria-hidden />
          <input className="fp-title display" value={folder.name} onChange={(e) => patch({ name: e.target.value })} aria-label="Folder name" />
          <Ring value={pct(folder)} color={folder.color} size={84} />
        </div>
        <div className="chip-row">
          {STATUSES.map((s) => (
            <button key={s} className={`status ${STATUS_CLASS[s]} ${folder.status === s ? "picked" : "unpicked"}`} onClick={() => patch({ status: s })}>{s}</button>
          ))}
          <span style={{ flex: 1 }} />
          {COLORS.map((c) => (
            <button key={c} aria-label="Folder colour" className={`swatch ${folder.color === c ? "on" : ""}`} style={{ background: c }} onClick={() => patch({ color: c })} />
          ))}
        </div>
      </section>

      <section className="card c-7">
        <div className="card-head">
          <div className="card-title display"><span className="icon-dot" style={{ background: folder.color }} />Tasks</div>
          <span className="card-tag">{folder.items.filter((i) => !i.done).length} OPEN</span>
        </div>
        <form className="todo-form" onSubmit={(e) => {
          e.preventDefault(); if (!task.trim()) return;
          items((i) => [...i, { id: uid(), text: task.trim(), done: false, ...(taskDue ? { due: taskDue } : {}) }]);
          setTask(""); setTaskDue("");
        }}>
          <input className="field" placeholder="Add a task to this folder…" value={task} onChange={(e) => setTask(e.target.value)} />
          <input className="field due-input" type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} aria-label="Due date (optional)" title="Due date (optional)" />
          <button className="pill-btn solid" type="submit">Add</button>
        </form>
        <p className="hint">Tasks with a due date show up in To-do → Deadlines and on the calendar.</p>
        <ul className="todo-list">
          {sorted.length === 0 && <li className="empty">Nothing in here yet.</li>}
          {sorted.map((it, i) => (
            <li key={it.id} className={`todo ${it.done ? "done" : ""}`} style={{ animationDelay: `${i * 35}ms` }}>
              <button className={`check ${it.done ? "on" : ""}`} aria-label="Toggle" onClick={() => items((all) => all.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}>{it.done && "✓"}</button>
              <input className="inline-edit todo-text" value={it.text} aria-label="Task" onChange={(e) => items((all) => all.map((x) => (x.id === it.id ? { ...x, text: e.target.value } : x)))} />
              {it.due && !it.done && <span className={`dl-when mono ${it.due < today ? "late" : ""}`}>{dueLabel(it.due, today)}</span>}
              <DueButton due={it.due} onChange={(v) => items((all) => all.map((x) => (x.id === it.id ? { ...x, due: v } : x)))} />
              <button className="link-btn" title="Copy this task to your to-do list" onClick={() => {
                setTodos((t) => [{ id: uid(), text: `${it.text} (${folder.name})`, done: false, scope: it.due ? "long" : "weekly", ...(it.due ? { due: it.due } : {}) }, ...t]);
                setSent(it.id); setTimeout(() => setSent(null), 1800);
              }}>{sent === it.id ? "Added ✓" : "→ To-do"}</button>
              <button className="todo-del" aria-label="Delete" onClick={() => items((all) => all.filter((x) => x.id !== it.id))}>×</button>
            </li>
          ))}
        </ul>
      </section>

      <div className="c-5 stack">
        <section className="card">
          <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--blue-bright)" }} />Links &amp; docs</div><span className="card-tag">{links.length}</span></div>
          <ul className="link-list">
            {links.length === 0 && <li className="empty">Save links to docs, sites or files here.</li>}
            {links.map((l) => (
              <li key={l.id} className="link-row">
                <a href={safeUrl(l.url)} target="_blank" rel="noopener noreferrer">
                  <span className="link-icon mono">↗</span>
                  <span className="link-body"><b>{l.label || host(l.url)}</b><span className="mono">{host(l.url)}</span></span>
                </a>
                <button className="todo-del" aria-label="Remove link" onClick={() => patch({ links: links.filter((x) => x.id !== l.id) })}>×</button>
              </li>
            ))}
          </ul>
          <form className="link-form" onSubmit={(e) => {
            e.preventDefault(); if (!link.url.trim()) return;
            patch({ links: [...links, { id: uid(), label: link.label.trim(), url: safeUrl(link.url.trim()) }] });
            setLink({ label: "", url: "" });
          }}>
            <input className="field compact" placeholder="Paste a link" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} />
            <input className="field compact" placeholder="Name (optional)" value={link.label} onChange={(e) => setLink({ ...link, label: e.target.value })} />
            <button className="pill-btn solid sm" type="submit">Save link</button>
          </form>
        </section>
        <section className="card">
          <div className="card-head"><div className="card-title display"><span className="icon-dot" style={{ background: "var(--purple)" }} />Pinned notes</div></div>
          <textarea className="field notes-area" rows={6} placeholder="Anything you want to keep handy for this folder…" value={folder.notes} onChange={(e) => patch({ notes: e.target.value })} />
        </section>
      </div>

      <section className="card c-12 journal">
        <div className="card-head">
          <div className="card-title display"><span className="icon-dot" style={{ background: "var(--green)" }} />Journal</div>
          <span className="card-tag">{n(journal.length, "ENTRY", "ENTRIES")}</span>
        </div>
        <form className="journal-form" onSubmit={(e) => {
          e.preventDefault(); if (!entry.trim()) return;
          patch({ journal: [{ id: uid(), date: entryDate, text: entry.trim() }, ...journal] });
          setEntry(""); setEntryDate(today);
        }}>
          <textarea className="field" rows={4} placeholder="Write freely: progress, thoughts, links to docs…" value={entry} onChange={(e) => setEntry(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) (e.currentTarget.form as HTMLFormElement).requestSubmit(); }} />
          <div className="journal-actions">
            <input className="field compact" type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value || today)} aria-label="Entry date" />
            <button className="pill-btn solid" type="submit">Save entry</button>
            <span className="hint">⌘↵ to save</span>
          </div>
        </form>
        <div className="journal-list">
          {journal.length === 0 && <div className="empty">No entries yet.</div>}
          {[...journal].sort((a, b) => b.date.localeCompare(a.date)).map((j, i) => (
            <article key={j.id} className="journal-entry" style={{ animationDelay: `${i * 50}ms` }}>
              <div className="je-head">
                <span className="mono je-date">{fmtDay(j.date).toUpperCase()}</span>
                <span>
                  <button className="link-btn" onClick={() => setEditing(editing === j.id ? null : j.id)}>{editing === j.id ? "Done" : "Edit"}</button>
                  <button className="link-btn danger" onClick={() => patch({ journal: journal.filter((x) => x.id !== j.id) })}>Delete</button>
                </span>
              </div>
              {editing === j.id
                ? <textarea className="field" rows={5} autoFocus value={j.text} onChange={(e) => patch({ journal: journal.map((x) => (x.id === j.id ? { ...x, text: e.target.value } : x)) })} />
                : <p className="je-text"><Linkified text={j.text} /></p>}
            </article>
          ))}
        </div>
      </section>

      <div className="c-12" style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
        {confirmDel ? (
          <>
            <span className="vault-note">Delete this folder, its tasks, journal and links?</span>
            <button className="link-btn danger" onClick={() => { setFolders((all) => all.filter((f) => f.id !== folder.id)); back(); }}>Delete</button>
            <button className="link-btn" onClick={() => setConfirmDel(false)}>Cancel</button>
          </>
        ) : <button className="link-btn danger" onClick={() => setConfirmDel(true)}>Delete folder</button>}
      </div>
    </div>
  );
}
