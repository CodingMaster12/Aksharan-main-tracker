"use client";
import { jarvis, useJarvis } from "@/lib/jarvisStore";

// The JARVIS emblem. Click it to talk; it animates while listening, thinking and speaking.
const BARS = 48;
const heights = Array.from({ length: BARS }, (_, i) => 10 + Math.round(18 * Math.abs(Math.sin(i * 1.7)) + 8 * Math.abs(Math.cos(i * 0.6))));

export default function Jarvis() {
  const { open, status } = useJarvis();
  const live = open && status !== "idle";
  const label = { idle: "AT YOUR SERVICE", listening: "LISTENING…", thinking: "THINKING…", speaking: "SPEAKING", confirm: "CONFIRM?" }[status];
  return (
    <button
      className={`jarvis ${live ? `live st-${status}` : ""}`}
      aria-label="Talk to J.A.R.V.I.S"
      onClick={() => jarvis.summon()}
    >
      <span className="jarvis-halo" />
      <svg className="rings" viewBox="0 0 300 300">
        <g className="ring-c">
          <circle cx="150" cy="150" r="146" fill="none" stroke="rgba(61,162,255,0.18)" strokeWidth="1" />
          <circle cx="150" cy="150" r="146" fill="none" stroke="#3da2ff" strokeWidth="2" strokeDasharray="2 14" />
        </g>
        <g className="ring-a">
          <circle cx="150" cy="150" r="128" fill="none" stroke="url(#jg)" strokeWidth="3" strokeDasharray="120 40 30 40" opacity="0.9" />
        </g>
        <g className="ring-b">
          <circle cx="150" cy="150" r="112" fill="none" stroke="#9b6bff" strokeWidth="2" strokeDasharray="60 30 10 30" opacity="0.85" />
          <circle cx="150" cy="38" r="4" fill="#22f08a" />
        </g>
        <circle className="ring-inner" cx="150" cy="150" r="70" fill="none" stroke="rgba(61,162,255,0.35)" strokeWidth="1" />
        <defs>
          <linearGradient id="jg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3da2ff" /><stop offset="0.6" stopColor="#9b6bff" /><stop offset="1" stopColor="#22f08a" />
          </linearGradient>
        </defs>
      </svg>
      <span className="jarvis-wave">
        {heights.map((h, i) => (
          <span key={i} style={{ height: h, transform: `rotate(${(360 / BARS) * i}deg) translateY(56px)`, animationDelay: `${(i % 8) * 0.12}s` }} />
        ))}
      </span>
      <span className="jarvis-core" />
      <span className="jarvis-status mono">
        <span className="dot blue" />
        <span className="js-idle">{live ? label : "J.A.R.V.I.S · ONLINE"}</span>
        <span className="js-hover">{live ? label : "CLICK OR ⌘J TO TALK"}</span>
      </span>
    </button>
  );
}
