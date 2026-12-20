"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { registerTouchId, touchIdMessage, touchIdSupported } from "@/lib/passkey";

/** Sidebar control: set up or remove Touch ID sign-in for this site. */
export default function TouchIdRow() {
  const [keys, setKeys] = useState<{ id: string }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone: "ok" | "err" } | null>(null);

  const load = () => supabase.from("passkeys").select("id").then(({ data }) => setKeys(data ?? []));
  useEffect(() => { load(); }, []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 4000); return () => clearTimeout(t); }, [msg]);

  const setup = async () => {
    if (!touchIdSupported()) return setMsg({ text: "Browser not supported", tone: "err" });
    setBusy(true); setMsg(null);
    try { await registerTouchId(); setMsg({ text: "Touch ID is ready", tone: "ok" }); await load(); }
    catch (e) { setMsg({ text: touchIdMessage(e), tone: "err" }); }
    setBusy(false);
  };
  const remove = async () => {
    setBusy(true);
    const { error } = await supabase.from("passkeys").delete().not("id", "is", null);
    setMsg(error ? { text: "Couldn't remove it", tone: "err" } : { text: "Touch ID removed", tone: "ok" });
    await load(); setBusy(false);
  };

  const on = !!keys?.length;
  return (
    <div className="touchid">
      <div className="sys-row"><span>TOUCH ID</span><span className={on ? "ok" : "warn-t"}>{keys === null ? "…" : on ? "ON" : "OFF"}</span></div>
      {keys !== null && (
        on
          ? <button className="touchid-btn subtle" onClick={remove} disabled={busy}>Remove Touch ID</button>
          : <button className={`touchid-btn ${busy ? "busy" : ""}`} onClick={setup} disabled={busy}>{busy ? "Touch the sensor…" : "Set up Touch ID"}</button>
      )}
      {msg && <div className={`touchid-msg ${msg.tone}`}>{msg.text}</div>}
    </div>
  );
}
