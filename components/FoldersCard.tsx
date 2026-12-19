"use client";
import { useState } from "react";
import { Folder, uid } from "@/lib/types";

const STATUS_CLASS = { Active: "", Urgent: "warn", Ongoing: "calm" } as const;
const COLORS = ["var(--cyan)", "var(--purple)", "var(--coral)", "#c7b2ff"];

export default function FoldersCard({ folders, setFolders }: {
  folders: Folder[]; setFolders: (fn: (f: Folder[]) => Folder[]) => void;
}) {
  const [name, setName] = useState("");
  return (
    <div className="card span-12" id="folders">
      <div className="card-head">
        <div className="card-title display"><span className="icon-dot" style={{ background: "var(--coral-light)" }} />Active folders</div>
        <form onSubmit={(e) => {
          e.preventDefault(); if (!name.trim()) return;
          setFolders((f) => [...f, { id: uid(), name: name.trim(), items: 0, status: "Active", color: COLORS[f.length % 4], progress: 0 }]);
          setName("");
        }}>
          <input className="field" style={{ padding: "0.5rem 0.9rem", width: 200 }} placeholder="+ New folder" value={name} onChange={(e) => setName(e.target.value)} />
        </form>
      </div>
      <div className="folders">
        {folders.map((f) => (
          <div className="folder" key={f.id}>
            <div className="folder-top">
              <div className="folder-icon" style={{ background: f.color }} />
              <span className={`status ${STATUS_CLASS[f.status]}`}>{f.status}</span>
            </div>
            <div>
              <div className="folder-name">{f.name}</div>
              <div className="folder-meta">{f.items} items · {f.progress}% complete</div>
            </div>
            <div className="progress"><div style={{ width: `${f.progress}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
