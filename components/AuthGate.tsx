"use client";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { OWNER_EMAIL, ownerFn, supabase } from "@/lib/supabase";
import { TOUCH_ID_HOST, prepareTouchIdLogin, signInWithTouchId, touchIdMessage, touchIdSupported, touchIdWrongSite } from "@/lib/passkey";
import Dashboard from "./Dashboard";

export default function AuthGate() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (session === undefined) return <div className="signin" />;
  if (!session) return <SignIn />;
  return <Dashboard key={session.user.id} />;
}

function Fingerprint() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 11v3a7 7 0 0 1-1.6 4.4" /><path d="M8.6 8.6A4.8 4.8 0 0 1 16.8 12v1.5a11 11 0 0 1-.9 4.4" />
      <path d="M7.2 12a4.8 4.8 0 0 1 .2-1.4" /><path d="M7.2 12v1.2a6 6 0 0 1-1.4 3.9" />
      <path d="M5 6.8A9 9 0 0 1 21 12v1" /><path d="M3 11a9 9 0 0 1 .6-2.6" /><path d="M14.4 21a16 16 0 0 0 .9-2" />
    </svg>
  );
}

function SignIn() {
  const [claimed, setClaimed] = useState<boolean | null>(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [scan, setScan] = useState(false);
  const [shake, setShake] = useState(0);

  useEffect(() => {
    ownerFn("GET").then((d) => { setClaimed(!!d.claimed); if (d.claimed) prepareTouchIdLogin(); }).catch(() => setClaimed(true));
  }, []);

  const fail = (msg: string) => { setError(msg); setShake(Date.now()); setBusy(false); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (claimed === false) {
      if (pw.length < 8) return fail("Use at least 8 characters.");
      if (pw !== pw2) return fail("Passwords don't match.");
      setBusy(true);
      try { await ownerFn("POST", { password: pw }); }
      catch (err) { return fail((err as Error).message); }
    } else {
      if (!pw) return touchIdSupported() && !touchIdWrongSite() ? touch() : fail("Enter your password.");
      setBusy(true);
    }
    const { error } = await supabase.auth.signInWithPassword({ email: OWNER_EMAIL, password: pw });
    if (error) return fail(error.message.includes("Invalid") ? "Access denied. Wrong password." : error.message);
  };

  const [ok, setOk] = useState(false);
  const touch = async () => {
    if (scan || busy) return;
    if (claimed === false) return fail("Set your password first. Touch ID can be added after you sign in.");
    if (!touchIdSupported()) return fail("This browser doesn't support Touch ID.");
    if (touchIdWrongSite()) { window.location.href = `https://${TOUCH_ID_HOST}${window.location.pathname}`; return; }
    setError(""); setScan(true);
    try {
      await signInWithTouchId();
      setOk(true); // the auth listener swaps in the dashboard
    } catch (e) {
      setScan(false);
      fail(touchIdMessage(e));
    }
  };
  const setup = claimed === false;

  return (
    <div className="signin">
      <div className="signin-orb" aria-hidden>
        <span className="so-ring r1" /><span className="so-ring r2" /><span className="so-ring r3" /><span className="so-core" />
      </div>
      <form className={`signin-card ${shake ? "shake" : ""}`} key={shake} onSubmit={submit}>
        <div className="signin-eyebrow mono"><span className="dot" /> J.A.R.V.I.S // SECURE ACCESS</div>
        <h1 className="signin-title display grad-text">{setup ? "Welcome." : "Welcome back."}</h1>
        <p className="signin-lead">{setup ? "First run. Choose the password you'll use to get in. Only a scrambled version is stored, so keep it somewhere safe." : "Touch the fingerprint (or press Enter) to use Touch ID, or type your password."}</p>

        <div className="signin-row">
          <input className="field signin-field mono" type="password" autoFocus autoComplete={setup ? "new-password" : "current-password"}
            placeholder={setup ? "Choose a password" : "Password"} value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Password" />
          <button type="button" className={`finger-btn ${scan ? "scan" : ""} ${ok ? "ok" : ""}`} onClick={touch} aria-label="Sign in with Touch ID" title="Sign in with Touch ID">
            <Fingerprint /><span className="finger-beam" />
          </button>
        </div>
        {setup && (
          <input className="field signin-field mono" type="password" autoComplete="new-password" placeholder="Type it again"
            value={pw2} onChange={(e) => setPw2(e.target.value)} aria-label="Confirm password" />
        )}

        <div className="signin-msg mono" aria-live="polite">
          {ok ? <span className="t-green">IDENTITY CONFIRMED</span> : scan ? <span className="t-purple">TOUCH THE SENSOR…</span> : error ? <span className="t-red">{error}</span> : claimed === null ? "CONNECTING…" : "\u00a0"}
        </div>
        <button className="pill-btn solid signin-go" disabled={busy || claimed === null}>
          {busy ? "Verifying…" : setup ? "Set password & enter" : "Enter"}
        </button>
      </form>
    </div>
  );
}
