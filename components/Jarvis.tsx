"use client";
import { useRef, useState } from "react";
import { jarvis, useJarvis } from "@/lib/jarvisStore";
import { setLook, useLook } from "@/lib/appearance";
import OrbCanvas from "./OrbCanvas";

// The Home emblem: a living golden energy sphere, or your own image brought to
// life with the same light show. Click it to talk; drop an image on it to change it.
export default function Jarvis() {
  const { open, status } = useJarvis();
  const look = useLook();
  const [hover, setHover] = useState(false);
  const [drag, setDrag] = useState(false);
  const [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const live = open && status !== "idle";
  const label = { idle: "AT YOUR SERVICE", listening: "LISTENING…", thinking: "THINKING…", speaking: "SPEAKING", confirm: "CONFIRM?" }[status];
  const use = (f?: File | null) => { if (f) setLook("orb", f).then(() => setErr(""), (e) => setErr(e.message)); };
  const st = open ? status : "idle";
  return (
    <div className={`jarvis-wrap ${drag ? "drag" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); use(e.dataTransfer.files[0]); }}>
      <button
        className={`jarvis orb ${look.orb ? "has-img" : ""} ${live ? `live st-${status}` : ""}`}
        aria-label="Talk to J.A.R.V.I.S"
        onClick={() => jarvis.summon()}
        onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      >
        {look.orb && (
          <span className={`img-orb st-${st} ${hover ? "hot" : ""}`} aria-hidden>
            <img src={look.orb} alt="" draggable={false} />
            <span className="img-orb-flare" />
          </span>
        )}
        {look.loaded && <OrbCanvas status={st} hover={hover} size={360} lite={!!look.orb} />}
        <span className="jarvis-status mono">
          <span className="dot orb-dot" />
          <span className="js-idle">{live ? label : "J.A.R.V.I.S · ONLINE"}</span>
          <span className="js-hover">{live ? label : "CLICK OR ⌘J TO TALK"}</span>
        </span>
      </button>
      <span className="look-chips">
        <button className="look-chip mono" onClick={() => file.current?.click()} title="Use your own image (or drop one on the emblem)">◐ {look.orb ? "CHANGE IMAGE" : "USE MY IMAGE"}</button>
        {look.orb && <button className="look-chip mono" onClick={() => setLook("orb", null).catch((e) => setErr(e.message))}>RESET</button>}
      </span>
      {err && <span className="look-err">{err}</span>}
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { use(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}
