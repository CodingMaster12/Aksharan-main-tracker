"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { deriveKey, newSalt, open as openVault, seal, VaultBlob } from "@/lib/crypto";
import { uid } from "@/lib/types";
import { supabase } from "@/lib/supabase";

type Field = { id: string; label: string; value: string };
type Login = { id: string; site: string; username: string; password: string; note: string };
type Note = { id: string; title: string; body: string };
type VaultData = { info: Field[]; logins: Login[]; notes: Note[] };

const IDLE_MS = 5 * 60 * 1000;
const EMPTY: VaultData = {
  info: ["Full name", "Date of birth", "Phone", "Email", "Address"].map((label) => ({ id: uid(), label, value: "" })),
  logins: [],
  notes: [],
};
type Tab = "info" | "logins" | "notes";

function LockIcon() {
  return (
    <div className="lock-ring">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="4" y="11" width="16" height="10" rx="2.5" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
    </div>
  );
}

export default function VaultCard({ onStatus }: { onStatus?: (exists: boolean) => void }) {
  const [blob, setBlob] = useState<VaultBlob | null | undefined>(undefined);
  const [session, setSession] = useState<{ key: CryptoKey; salt: Uint8Array } | null>(null);
  const [data, setData] = useState<VaultData | null>(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("info");
  const [confirmErase, setConfirmErase] = useState(false);
  useEffect(() => { if (blob !== undefined) onStatus?.(!!blob); }, [blob, onStatus]);
  const idle = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    supabase.from("vault").select("blob").maybeSingle().then(({ data, error }) => {
      if (error) { setError("Couldn't load the vault. Check your connection."); return; }
      setBlob(data ? (data.blob as VaultBlob) : null);
    });
  }, []);

  const lock = useCallback(() => {
    setSession(null); setData(null); setPw(""); setPw2(""); setError("");
  }, []);

  // Re-encrypt and save shortly after each change while unlocked.
  // Only the encrypted blob is ever sent to the cloud.
  useEffect(() => {
    if (!session || !data) return;
    const t = setTimeout(async () => {
      const b = await seal(session.key, session.salt, data);
      const { error } = await supabase.from("vault").upsert({ blob: b }, { onConflict: "user_id" });
      if (error) setError("Couldn't save the vault. Your last change may not be stored.");
      else setBlob(b);
    }, 400);
    return () => clearTimeout(t);
  }, [data, session]);

  // Auto-lock after 5 minutes without activity.
  useEffect(() => {
    if (!session) return;
    const reset = () => { if (idle.current) clearTimeout(idle.current); idle.current = setTimeout(lock, IDLE_MS); };
    const events = ["mousemove", "keydown", "click", "touchstart"];
    events.forEach((e) => window.addEventListener(e, reset));
    reset();
    return () => { events.forEach((e) => window.removeEventListener(e, reset)); if (idle.current) clearTimeout(idle.current); };
  }, [session, lock]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return setError("Use at least 8 characters.");
    if (pw !== pw2) return setError("Passwords don't match.");
    setBusy(true);
    const salt = newSalt();
    const key = await deriveKey(pw, salt);
    setSession({ key, salt }); setData(EMPTY); setPw(""); setPw2(""); setError(""); setBusy(false);
  };

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blob) return;
    setBusy(true);
    try {
      const { key, salt, value } = await openVault<VaultData>(pw, blob);
      setSession({ key, salt }); setData(value); setPw(""); setError("");
    } catch {
      setError("Wrong password.");
    }
    setBusy(false);
  };

  const erase = async () => {
    const { data: u } = await supabase.auth.getUser();
    if (u.user) await supabase.from("vault").delete().eq("user_id", u.user.id);
    setBlob(null); setConfirmErase(false); lock();
  };

  const update = (fn: (d: VaultData) => VaultData) => setData((d) => (d ? fn(d) : d));

  const head = (
    <div className="card-head">
      <div className="card-title display"><span className="icon-dot" style={{ background: "var(--purple)" }} />Private vault</div>
      {session ? <button className="ghost-btn" onClick={lock}>Lock</button> : <span className="card-tag">{blob ? "Locked" : "Not set up"}</span>}
    </div>
  );

  if (blob === undefined) return <div className="card" id="vault">{head}</div>;

  if (!session || !data) {
    return (
      <div className="card" id="vault">
        {head}
        <form className="vault-lock" onSubmit={blob ? unlock : create}>
          <LockIcon />
          <div className="display" style={{ fontSize: "1.3rem", fontWeight: 700 }}>
            {blob ? "Only you can open this." : "Create your master password"}
          </div>
          <p className="vault-note">
            {blob
              ? "Enter your master password to view and edit your info, passwords and notes."
              : "Everything in the vault is encrypted with this password on your device. It can't be recovered, so keep it safe."}
          </p>
          <input className="field" type="password" placeholder="Master password" value={pw} autoComplete={blob ? "current-password" : "new-password"} onChange={(e) => setPw(e.target.value)} />
          {!blob && <input className="field" type="password" placeholder="Confirm password" value={pw2} autoComplete="new-password" onChange={(e) => setPw2(e.target.value)} />}
          {error && <div className="form-error">{error}</div>}
          <button className="pill-btn" type="submit" disabled={busy}>{busy ? "Working…" : blob ? "Unlock vault" : "Create vault"}</button>
          {blob && (confirmErase ? (
            <div className="vault-note">
              This deletes everything in the vault for good.{" "}
              <button type="button" className="link-btn danger" onClick={erase}>Erase vault</button>{" "}
              <button type="button" className="link-btn" onClick={() => setConfirmErase(false)}>Cancel</button>
            </div>
          ) : (
            <button type="button" className="link-btn" onClick={() => setConfirmErase(true)}>Forgot password?</button>
          ))}
        </form>
      </div>
    );
  }

  return (
    <div className="card" id="vault">
      {head}
      <div className="tabs">
        {(["info", "logins", "notes"] as Tab[]).map((t) => (
          <button key={t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
            {t === "info" ? "My info" : t === "logins" ? `Passwords (${data.logins.length})` : `Notes (${data.notes.length})`}
          </button>
        ))}
      </div>
      <div className="vault-scroll">
        {tab === "info" && <InfoTab data={data} update={update} />}
        {tab === "logins" && <LoginsTab data={data} update={update} />}
        {tab === "notes" && <NotesTab data={data} update={update} />}
      </div>
      <p className="vault-note" style={{ marginTop: "0.8rem" }}>Encrypted in your browser, then saved to the cloud. Locks after 5 minutes idle.</p>
    </div>
  );
}

type TabProps = { data: VaultData; update: (fn: (d: VaultData) => VaultData) => void };

function InfoTab({ data, update }: TabProps) {
  const set = (id: string, patch: Partial<Field>) =>
    update((d) => ({ ...d, info: d.info.map((f) => (f.id === id ? { ...f, ...patch } : f)) }));
  return (
    <div className="vault-items">
      {data.info.map((f) => (
        <div className="info-row" key={f.id}>
          <input className="info-label" value={f.label} onChange={(e) => set(f.id, { label: e.target.value })} aria-label="Field name" />
          <input className="field compact" value={f.value} placeholder="—" onChange={(e) => set(f.id, { value: e.target.value })} aria-label={f.label} />
          <button className="todo-del" aria-label="Remove field" onClick={() => update((d) => ({ ...d, info: d.info.filter((x) => x.id !== f.id) }))}>×</button>
        </div>
      ))}
      <button className="ghost-btn" style={{ alignSelf: "flex-start" }}
        onClick={() => update((d) => ({ ...d, info: [...d.info, { id: uid(), label: "New field", value: "" }] }))}>+ Add field</button>
    </div>
  );
}

function LoginsTab({ data, update }: TabProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const set = (id: string, patch: Partial<Login>) =>
    update((d) => ({ ...d, logins: d.logins.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  const copy = async (l: Login) => {
    await navigator.clipboard.writeText(l.password);
    setCopied(l.id); setTimeout(() => setCopied(null), 1500);
  };
  const add = () => {
    const id = uid();
    update((d) => ({ ...d, logins: [{ id, site: "", username: "", password: "", note: "" }, ...d.logins] }));
    setEditing(id);
  };

  return (
    <div className="vault-items">
      <button className="ghost-btn" style={{ alignSelf: "flex-start" }} onClick={add}>+ Add password</button>
      {data.logins.length === 0 && <div className="empty">No passwords saved yet.</div>}
      {data.logins.map((l) => editing === l.id ? (
        <div className="vault-edit" key={l.id}>
          <input className="field compact" placeholder="Site or app" value={l.site} onChange={(e) => set(l.id, { site: e.target.value })} autoFocus />
          <input className="field compact" placeholder="Username or email" value={l.username} onChange={(e) => set(l.id, { username: e.target.value })} autoComplete="off" />
          <input className="field compact" placeholder="Password" value={l.password} onChange={(e) => set(l.id, { password: e.target.value })} autoComplete="off" />
          <input className="field compact" placeholder="Note (optional)" value={l.note} onChange={(e) => set(l.id, { note: e.target.value })} />
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button className="pill-btn" onClick={() => setEditing(null)}>Done</button>
            <button className="link-btn danger" onClick={() => { update((d) => ({ ...d, logins: d.logins.filter((x) => x.id !== l.id) })); setEditing(null); }}>Delete</button>
          </div>
        </div>
      ) : (
        <div className="vault-item" key={l.id}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 500 }}>{l.site || "Untitled"}</div>
            <div className="folder-meta">{l.username}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <span className="secret">{shown === l.id ? l.password : "••••••••"}</span>
            <button className="link-btn" onClick={() => setShown(shown === l.id ? null : l.id)}>{shown === l.id ? "Hide" : "Show"}</button>
            <button className="link-btn" onClick={() => copy(l)}>{copied === l.id ? "Copied" : "Copy"}</button>
            <button className="link-btn" onClick={() => setEditing(l.id)}>Edit</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function NotesTab({ data, update }: TabProps) {
  const set = (id: string, patch: Partial<Note>) =>
    update((d) => ({ ...d, notes: d.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));
  return (
    <div className="vault-items">
      <button className="ghost-btn" style={{ alignSelf: "flex-start" }}
        onClick={() => update((d) => ({ ...d, notes: [{ id: uid(), title: "", body: "" }, ...d.notes] }))}>+ Add note</button>
      {data.notes.length === 0 && <div className="empty">No private notes yet.</div>}
      {data.notes.map((n) => (
        <div className="vault-edit" key={n.id}>
          <div style={{ display: "flex", gap: "0.4rem" }}>
            <input className="field compact" placeholder="Title" value={n.title} onChange={(e) => set(n.id, { title: e.target.value })} />
            <button className="todo-del" style={{ opacity: 0.8 }} aria-label="Delete note" onClick={() => update((d) => ({ ...d, notes: d.notes.filter((x) => x.id !== n.id) }))}>×</button>
          </div>
          <textarea className="field compact" rows={3} placeholder="Write anything…" value={n.body} onChange={(e) => set(n.id, { body: e.target.value })} />
        </div>
      ))}
    </div>
  );
}
