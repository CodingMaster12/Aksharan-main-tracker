// Decorative JARVIS voice emblem. Not wired to any audio yet.
const BARS = 48;
const heights = Array.from({ length: BARS }, (_, i) => 10 + Math.round(18 * Math.abs(Math.sin(i * 1.7)) + 8 * Math.abs(Math.cos(i * 0.6))));

export default function Jarvis() {
  return (
    <div className="jarvis" aria-label="JARVIS voice (offline)">
      <svg className="rings" viewBox="0 0 300 300">
        <g className="ring-c">
          <circle cx="150" cy="150" r="146" fill="none" stroke="rgba(61,162,255,0.18)" strokeWidth="1" />
          <circle cx="150" cy="150" r="146" fill="none" stroke="#3da2ff" strokeWidth="2" strokeDasharray="2 14" />
        </g>
        <g className="ring-a">
          <circle cx="150" cy="150" r="128" fill="none" stroke="#3da2ff" strokeWidth="3" strokeDasharray="120 40 30 40" opacity="0.8" />
        </g>
        <g className="ring-b">
          <circle cx="150" cy="150" r="112" fill="none" stroke="#9b6bff" strokeWidth="2" strokeDasharray="60 30 10 30" opacity="0.85" />
          <circle cx="150" cy="38" r="4" fill="#22f08a" />
        </g>
        <circle cx="150" cy="150" r="70" fill="none" stroke="rgba(61,162,255,0.35)" strokeWidth="1" />
      </svg>
      <div className="jarvis-wave">
        {heights.map((h, i) => (
          <span key={i} style={{ height: h, transform: `rotate(${(360 / BARS) * i}deg) translateY(56px)`, animationDelay: `${(i % 8) * 0.12}s` }} />
        ))}
      </div>
      <div className="jarvis-core" />
      <div className="jarvis-status"><span className="dot blue" /> J.A.R.V.I.S · STANDBY</div>
    </div>
  );
}
