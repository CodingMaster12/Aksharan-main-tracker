"use client";
import { useState } from "react";
import { jarvis, useJarvis } from "@/lib/jarvisStore";
import OrbCanvas from "./OrbCanvas";

// The Home emblem: a living golden energy sphere. Click it to talk; it burns
// brighter while listening, thinking and speaking.
export default function Jarvis() {
  const { open, status } = useJarvis();
  const [hover, setHover] = useState(false);
  const live = open && status !== "idle";
  const label = { idle: "AT YOUR SERVICE", listening: "LISTENING…", thinking: "THINKING…", speaking: "SPEAKING", confirm: "CONFIRM?" }[status];
  return (
    <button
      className={`jarvis orb ${live ? `live st-${status}` : ""}`}
      aria-label="Talk to J.A.R.V.I.S"
      onClick={() => jarvis.summon()}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
    >
      <OrbCanvas status={open ? status : "idle"} hover={hover} size={360} />
      <span className="jarvis-status mono">
        <span className="dot orb-dot" />
        <span className="js-idle">{live ? label : "J.A.R.V.I.S · ONLINE"}</span>
        <span className="js-hover">{live ? label : "CLICK OR ⌘J TO TALK"}</span>
      </span>
    </button>
  );
}
