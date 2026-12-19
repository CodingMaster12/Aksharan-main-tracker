"use client";
import { useState } from "react";

const PREVIEW = [
  { label: "Personal info", kind: "Profile" },
  { label: "Passwords", kind: "Logins" },
  { label: "Documents & IDs", kind: "Files" },
  { label: "Accounts & notes", kind: "Notes" },
];

export default function VaultCard() {
  const [open, setOpen] = useState(false);
  return (
    <div className="card span-5" id="vault">
      <div className="card-head">
        <div className="card-title display"><span className="icon-dot" style={{ background: "#c7b2ff" }} />Private vault</div>
        <span className="card-tag">{open ? "Preview" : "Locked"}</span>
      </div>
      {!open ? (
        <div className="vault-lock">
          <div className="lock-ring">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="4" y="11" width="16" height="10" rx="2.5" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          </div>
          <div className="display" style={{ fontSize: "1.3rem", fontWeight: 700 }}>Only you can open this.</div>
          <p className="vault-note">Personal info, passwords and documents live here, encrypted and editable only by you.</p>
          <button className="pill-btn" onClick={() => setOpen(true)}>Unlock vault</button>
        </div>
      ) : (
        <>
          <div className="vault-items">
            {PREVIEW.map((v) => (
              <div className="vault-item" key={v.label}>
                <span>{v.label}</span>
                <span className="secret">••••••••</span>
              </div>
            ))}
          </div>
          <p className="vault-note" style={{ marginTop: "0.9rem" }}>
            Design preview only. Real sign-in and encryption get wired up before anything sensitive goes in.
          </p>
          <button className="ghost-btn" style={{ marginTop: "0.8rem" }} onClick={() => setOpen(false)}>Lock</button>
        </>
      )}
    </div>
  );
}
