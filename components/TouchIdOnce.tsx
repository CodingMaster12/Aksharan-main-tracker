"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { prepareTouchIdSetup, registerTouchId, touchIdMessage, touchIdSupported, touchIdWrongSite } from "@/lib/passkey";

/**
 * One-time Touch ID setup. Shows a small card only if this account has no
 * Touch ID saved yet. Once it's saved (encrypted in iCloud Keychain, public key
 * on the server) it never expires and this card never appears again.
 */
export default function TouchIdOnce() {
  const [need, setNeed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!touchIdSupported() || touchIdWrongSite()) return;
    supabase.from("passkeys").select("id").limit(1).then(({ data, error }) => {
      if (error || data?.length) return;
      setNeed(true);
      prepareTouchIdSetup(); // so the click opens Touch ID instantly
    });
  }, []);

  if (!need) return null;
  const setup = async () => {
    setBusy(true); setMsg("");
    try { await registerTouchId(); setMsg("Touch ID is saved. You won't be asked again."); setTimeout(() => setNeed(false), 2500); }
    catch (e) { setMsg(touchIdMessage(e)); prepareTouchIdSetup(); }
    setBusy(false);
  };
  return (
    <div className="touchid-once" role="dialog" aria-label="Turn on Touch ID">
      <div className="mono touchid-once-h">ONE-TIME SETUP</div>
      <p>Turn on Touch ID so you never need the password again.</p>
      <div className="touchid-once-row">
        <button className={`pill-btn solid ${busy ? "busy" : ""}`} onClick={setup} disabled={busy}>{busy ? "Touch the sensor…" : "Turn on Touch ID"}</button>
        <button className="pill-btn" onClick={() => setNeed(false)}>Later</button>
      </div>
      {msg && <div className="touchid-msg mono">{msg}</div>}
    </div>
  );
}
