"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Folder, FolderStatus, uid } from "@/lib/types";

const STATUSES: FolderStatus[] = ["Active", "Urgent", "Ongoing", "Paused", "Done"];
const STATUS_CLASS: Record<FolderStatus, string> = { Active: "", Urgent: "warn", Ongoing: "calm", Paused: "muted", Done: "calm" };
const COLORS = ["var(--cyan)", "var(--purple)", "var(--coral)", "#c7b2ff"];
const pct = (f: Folder) => (f.items.length ? Math.round((f.items.filter((i) => i.done).length / f.items.length) * 100) : 0);

export default function FoldersCard({ folders, setFolders }: {
  folders: Folder[]; setFolders: (fn: (f: Folder[]) => Folder[]) => void;
}) {
  const [name, setName] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const current = folders.find((f) => f.id === openId) ?? null;
  const patch = (id: string, p: Partial<Folder>) => setFolders((all) => all.map((f) => (f.id === id ? { ...f, ...p } : f)));

  return (
    <div className="card span-12" id="folders">
      <div className="card-head">
        <div className="card-title display"><span className="icon-dot" style={{ background: "var(--coral-light)" }} />Active folders</div>
        <form onSubmit={(e) => {
          e.preventDefault(); if (!name.trim()) return;
          const id = uid();
          setFolders((f) => [...f, { id, name: name.trim(), status: "Active", color: COLORS[f.length % 4], notes: "", items: [] }]);
          setName(""); setOpenId(id);
        }}>
          <input className="field" style={{ padding: "0.5rem 0.9rem", width: 200 }} placeholder="+ New folder" value={name} onChange={(e) => setName(e.target.value)} />
        </form>
      </div>
      <div className="folders">
        {folders.length === 0 && <div className="empty">No folders yet. Add one for anything going on in your life.</div>}
        {folders.map((f) => (
          <button className="folder" key={f.id} onClick={() => setOpenId(f.id)}>
            <div className="folder-top">
              <div className="folder-icon" style={{ background: f.color }} />
              <span className={`status ${STATUS_CLASS[f.status]}`}>{f.status}</span>
            </div>
            <div style={{ textAlign: "left" }}>
              <div className="folder-name">{f.name}</div>
              <div className="folder-meta">{f.items.length} items · {pct(f)}% complete</div>
            </div>
            <div className="progress"><div style={{ width: `${pct(f)}%` }} /></div>
          </button>
        ))}
      </div>
      {current && (
        <FolderPanel
          folder={current}
          onClose={() => setOpenId(null)}
          onChange={(p) => patch(current.id, p)}
          onDelete={() => { setFolders((all) => all.filter((f) => f.id !== current.id)); setOpenId(null); }}
        />
      )}
    </div>
  );
}

function FolderPanel({ folder, onClose, onChange, onDelete }: {
  folder: Folder; onClose: () => void; onChange: (p: Partial<Folder>) => void; onDelete: () => void;
}) {
  const [text, setText] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const setItems = (fn: (i: Folder["items"]) => Folder["items"]) => onChange({ items: fn(folder.items) });

  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel card" role="dialog" aria-label={folder.name}>
        <div className="card-head">
          <div className="folder-icon" style={{ background: folder.color, flex: "none" }} />
          <input className="panel-title display" value={folder.name} onChange={(e) => onChange({ name: e.target.value })} aria-label="Folder name" />
          <button className="ghost-btn" onClick={onClose}>Close</button>
        </div>
        <div className="chip-row">
          {STATUSES.map((s) => (
            <button key={s} className={`status ${STATUS_CLASS[s]} ${folder.status === s ? "picked" : "unpicked"}`} onClick={() => onChange({ status: s })}>{s}</button>
          ))}
          <span style={{ flex: 1 }} />
          {COLORS.map((c) => (
            <button key={c} aria-label="Folder colour" className={`swatch ${folder.color === c ? "on" : ""}`} style={{ background: c }} onClick={() => onChange({ color: c })} />
          ))}
        </div>
        <div className="progress" style={{ margin: "1rem 0" }}><div style={{ width: `${pct(folder)}%` }} /></div>
        <form className="todo-form" onSubmit={(e) => {
          e.preventDefault(); if (!text.trim()) return;
          setItems((i) => [...i, { id: uid(), text: text.trim(), done: false }]); setText("");
        }}>
          <input className="field" placeholder="Add an item to this folder…" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
          <button className="pill-btn coral" type="submit">Add</button>
        </form>
        <ul className="todo-list">
          {folder.items.length === 0 && <li className="empty">Nothing in here yet.</li>}
          {folder.items.map((it) => (
            <li key={it.id} className={`todo ${it.done ? "done" : ""}`}>
              <button className={`check ${it.done ? "on" : ""}`} aria-label="Toggle"
                onClick={() => setItems((all) => all.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}>{it.done && "✓"}</button>
              <input className="inline-edit todo-text" value={it.text}
                onChange={(e) => setItems((all) => all.map((x) => (x.id === it.id ? { ...x, text: e.target.value } : x)))} />
              <button className="todo-del" aria-label="Delete" onClick={() => setItems((all) => all.filter((x) => x.id !== it.id))}>×</button>
            </li>
          ))}
        </ul>
        <textarea className="field" rows={3} style={{ marginTop: "1rem" }} placeholder="Notes for this folder…" value={folder.notes} onChange={(e) => onChange({ notes: e.target.value })} />
        <div style={{ marginTop: "1rem", display: "flex", gap: "0.6rem", alignItems: "center" }}>
          {confirmDel ? (
            <>
              <span className="vault-note">Delete this folder and everything in it?</span>
              <button className="link-btn danger" onClick={onDelete}>Delete</button>
              <button className="link-btn" onClick={() => setConfirmDel(false)}>Cancel</button>
            </>
          ) : (
            <button className="link-btn danger" onClick={() => setConfirmDel(true)}>Delete folder</button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
