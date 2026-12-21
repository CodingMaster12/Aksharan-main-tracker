"use client";
import { useRef } from "react";

const short = (k: string) => new Date(k + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });

/** A small 📅 button that sets (or clears) a due date. */
export default function DueButton({ due, onChange }: { due?: string; onChange: (v: string | undefined) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <span className={`due-btn ${due ? "set" : ""}`}>
      <button type="button" className="mono" title={due ? "Change the due date" : "Set a due date"} aria-label={due ? `Due ${short(due)}, change` : "Set a due date"}
        onClick={() => { const el = input.current; if (!el) return; if (typeof el.showPicker === "function") { try { el.showPicker(); return; } catch { /* fall through */ } } el.focus(); el.click(); }}>
        📅{due ? ` ${short(due)}` : ""}
      </button>
      <input ref={input} type="date" className="due-hidden" tabIndex={-1} aria-hidden value={due ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />
      {due && <button type="button" className="due-clear" aria-label="Clear due date" title="Clear due date" onClick={() => onChange(undefined)}>×</button>}
    </span>
  );
}
