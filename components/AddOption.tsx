"use client";
import { useState } from "react";
import { OPTION_COLORS } from "@/lib/options";

/** A "+ Add your own" chip that opens into a name box and colour picker. */
export default function AddOption({ label = "Add your own", onAdd, existing }: {
  label?: string; existing: string[]; onAdd: (name: string, color: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState(OPTION_COLORS[4]);
  const clash = existing.some((e) => e.toLowerCase() === name.trim().toLowerCase());

  if (!open) return <button type="button" className="filter-chip add-chip" onClick={() => setOpen(true)}>+ {label}</button>;

  const save = () => {
    const n = name.trim().slice(0, 40);
    if (!n || clash) return;
    onAdd(n, color);
    setName(""); setOpen(false);
  };
  return (
    <span className="add-option">
      <input className="field compact" autoFocus placeholder="Name, e.g. Gym" value={name} maxLength={40}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } if (e.key === "Escape") setOpen(false); }} />
      <span className="add-option-colors">
        {OPTION_COLORS.map((c) => (
          <button type="button" key={c} aria-label="Option colour" className={`swatch ${color === c ? "on" : ""}`} style={{ background: c }} onClick={() => setColor(c)} />
        ))}
      </span>
      <button type="button" className="pill-btn solid sm" onClick={save} disabled={!name.trim() || clash}>{clash ? "Exists" : "Add"}</button>
      <button type="button" className="link-btn" onClick={() => setOpen(false)}>Cancel</button>
    </span>
  );
}
