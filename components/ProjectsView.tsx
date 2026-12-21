"use client";
import { useState } from "react";
import { dayKey } from "@/lib/useStoredState";
import { CustomOption, Project, ProjectCategory, uid } from "@/lib/types";
import { BASE_PROJECT, hashColor, projectCats } from "@/lib/options";
import AddOption from "./AddOption";

const STATUS_CLASS = { Idea: "calm", Building: "", Live: "good", Paused: "muted" } as const;
const STATUSES = Object.keys(STATUS_CLASS) as Project["status"][];
const host = (u: string) => { try { return new URL(u).host.replace(/^www\./, ""); } catch { return u; } };
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : `https://${u}`);

export default function ProjectsView({ projects, setProjects, options, setOptions }: {
  projects: Project[]; setProjects: (fn: (p: Project[]) => Project[]) => void;
  options: CustomOption[]; setOptions: (fn: (o: CustomOption[]) => CustomOption[]) => void;
}) {
  const CATS = projectCats(options);
  const catOf = (id: string) => CATS.find((c) => c.id === id) ?? { id, label: id, color: hashColor(id), glyph: id.slice(0, 1).toUpperCase() };
  const [filter, setFilter] = useState<ProjectCategory>("All");
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", url: "", category: "Coding" as ProjectCategory, description: "" });

  const shown = [...projects].filter((p) => filter === "All" || p.category === filter).sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  const patch = (id: string, p: Partial<Project>) => setProjects((all) => all.map((x) => (x.id === id ? { ...x, ...p } : x)));

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    setProjects((p) => [{ id: uid(), ...draft, name: draft.name.trim(), url: draft.url.trim() ? safeUrl(draft.url.trim()) : "", status: "Idea", addedAt: dayKey(new Date()) }, ...p]);
    setDraft({ name: "", url: "", category: draft.category, description: "" });
    setAdding(false);
  };

  return (
    <div className="grid">
      <section className="card c-12">
        <div className="card-head" style={{ flexWrap: "wrap" }}>
          <div className="chip-row">
            {["All", ...CATS.map((c) => c.id)].map((c) => {
              const n = c === "All" ? projects.length : projects.filter((p) => p.category === c).length;
              const custom = options.find((o) => o.list === "project" && o.label === c && !BASE_PROJECT.some((b) => b.id === c));
              return (
                <span key={c} className="chip-wrap">
                  <button className={`filter-chip ${filter === c ? "active" : ""}`} onClick={() => setFilter(c)}>{c === "Venture" ? "Ventures" : c} <span className="mono">{n}</span></button>
                  {custom && <button className="chip-x" aria-label={`Remove ${c} category`} title="Remove this category (projects keep it)"
                    onClick={() => { setOptions((all) => all.filter((o) => o.id !== custom.id)); if (filter === c) setFilter("All"); }}>×</button>}
                </span>
              );
            })}
            <AddOption label="Add category" existing={CATS.map((c) => c.id)}
              onAdd={(label, color) => setOptions((all) => [...all, { id: uid(), list: "project", label, color }])} />
          </div>
          <button className="pill-btn solid" onClick={() => setAdding((a) => !a)}>{adding ? "Cancel" : "+ Add project"}</button>
        </div>

        {adding && (
          <form className="add-panel" onSubmit={save}>
            <input className="field" placeholder="Project name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus />
            <input className="field" placeholder="Link (github.com/…, website, doc)" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
            <select className="field" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as ProjectCategory })}>
              {CATS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <input className="field span-all" placeholder="Short description (optional)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            <button className="pill-btn solid" type="submit">Save project</button>
          </form>
        )}

        <div className="project-grid">
          {shown.length === 0 && <div className="empty">No projects here yet.</div>}
          {shown.map((p, i) => {
            const cat = catOf(p.category);
            const editing = editId === p.id;
            return (
              <article className="project" key={p.id} style={{ ["--c" as string]: cat.color, animationDelay: `${i * 50}ms` }}>
                <div className="project-top">
                  <span className="project-glyph mono">{cat.glyph}</span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    {editing
                      ? <input className="inline-edit project-name" value={p.name} onChange={(e) => patch(p.id, { name: e.target.value })} autoFocus />
                      : <div className="project-name">{p.name}</div>}
                    <div className="folder-meta">{cat.label.toUpperCase()} · ADDED {new Date(p.addedAt + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" }).toUpperCase()}</div>
                  </div>
                  {editing ? (
                    <select className="scope-pick mono" value={p.status} onChange={(e) => patch(p.id, { status: e.target.value as Project["status"] })}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  ) : <span className={`status ${STATUS_CLASS[p.status]}`}>{p.status}</span>}
                </div>
                {editing ? (
                  <>
                    <input className="field compact" placeholder="Link" value={p.url} onChange={(e) => patch(p.id, { url: e.target.value })} />
                    <textarea className="field compact" rows={2} value={p.description} onChange={(e) => patch(p.id, { description: e.target.value })} />
                  </>
                ) : <p className="project-desc">{p.description || "No description."}</p>}
                <div className="project-foot">
                  {p.url ? (
                    <a className="link-out mono" href={safeUrl(p.url)} target="_blank" rel="noopener noreferrer">↗ {host(safeUrl(p.url))}</a>
                  ) : <span className="folder-meta">No link</span>}
                  <span style={{ display: "flex", gap: "0.3rem" }}>
                    <button className="link-btn" onClick={() => setEditId(editing ? null : p.id)}>{editing ? "Done" : "Edit"}</button>
                    <button className="link-btn danger" onClick={() => setProjects((all) => all.filter((x) => x.id !== p.id))}>Delete</button>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
