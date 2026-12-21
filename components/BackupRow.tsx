"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const TABLES = ["todos", "events", "habits", "folders", "projects", "appointments", "options", "vault"] as const;

/** Sidebar: last weekly cloud backup, plus a button to download everything as a file. */
export default function BackupRow() {
  const [last, setLast] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase.from("backups").select("taken_at").order("taken_at", { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => setLast(data?.taken_at ?? null));
  }, []);

  const download = async () => {
    setBusy(true);
    const out: Record<string, unknown> = { exported_at: new Date().toISOString() };
    for (const t of TABLES) out[t] = (await supabase.from(t).select("*")).data ?? [];
    const url = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = `jarvis-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(url);
    setBusy(false);
  };

  return (
    <div className="touchid">
      <div className="sys-row"><span>BACKUP</span><span className="ok">{last === undefined ? "…" : last ? new Date(last).toLocaleDateString(undefined, { month: "short", day: "numeric" }).toUpperCase() : "SUN"}</span></div>
      <button className="touchid-btn subtle" onClick={download} disabled={busy} title="Weekly cloud backups run every Sunday. This downloads everything now.">
        {busy ? "Preparing…" : "Download backup"}
      </button>
    </div>
  );
}
