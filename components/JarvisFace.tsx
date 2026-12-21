"use client";
// J.A.R.V.I.S's face: an original holographic helmet made of angular plates,
// with eyes that react while you talk and a voice-bar mouth when it speaks.
// Surrounded by rotating rings and small data blocks flying around it.
import type { JarvisStatus } from "@/lib/jarvisStore";

const BARS = Array.from({ length: 11 }, (_, i) => i);
const BLOCKS = Array.from({ length: 22 }, (_, i) => ({
  r: 54 + ((i * 37) % 30),          // orbit radius, % of half the size
  d: 7 + ((i * 13) % 11),           // seconds per lap
  w: -((i * 29) % 17),              // start offset
  s: 4 + ((i * 5) % 8),             // block size px
  c: ["#3da2ff", "#9b6bff", "#22f08a", "#ff3d5e", "#2ee6e6"][i % 5],
  rev: i % 3 === 0,
}));

export default function JarvisFace({ status, hearing, size = 260, onClick, label }: {
  status: JarvisStatus; hearing: boolean; size?: number; onClick?: () => void; label: string;
}) {
  return (
    <button className={`jf st-${status} ${hearing ? "hearing" : ""}`} style={{ width: size, height: size }} onClick={onClick} aria-label={label}>
      <span className="jf-aura" aria-hidden />
      <span className="jf-ring jr1" aria-hidden /><span className="jf-ring jr2" aria-hidden /><span className="jf-ring jr3" aria-hidden />
      <span className="jf-blocks" aria-hidden>
        {BLOCKS.map((b, i) => (
          <span key={i} className={`jf-orbit ${b.rev ? "rev" : ""}`} style={{ ["--d" as string]: `${b.d}s`, ["--w" as string]: `${b.w}s` }}>
            <i style={{ ["--r" as string]: `${b.r}%`, ["--s" as string]: `${b.s}px`, ["--c" as string]: b.c }} />
          </span>
        ))}
      </span>
      <svg className="jf-svg" viewBox="0 0 200 220" aria-hidden>
        <defs>
          <linearGradient id="jfEdge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3da2ff" /><stop offset="0.55" stopColor="#9b6bff" /><stop offset="1" stopColor="#22f08a" />
          </linearGradient>
          <linearGradient id="jfPlate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3da2ff" stopOpacity="0.28" /><stop offset="1" stopColor="#9b6bff" stopOpacity="0.06" />
          </linearGradient>
          <radialGradient id="jfEye" cx="0.5" cy="0.5" r="0.6">
            <stop offset="0" stopColor="#ffffff" /><stop offset="0.45" stopColor="var(--jf-eye)" /><stop offset="1" stopColor="var(--jf-eye)" stopOpacity="0" />
          </radialGradient>
          <filter id="jfGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        {/* head outline: a faceted shield, wider at the brow */}
        <path className="jf-head" d="M100 8 L150 22 L178 62 L176 120 L160 168 L128 204 L100 214 L72 204 L40 168 L24 120 L22 62 L50 22 Z" />
        {/* plates */}
        <path className="jf-plate" d="M100 18 L144 30 L166 64 L130 74 L100 66 L70 74 L34 64 L56 30 Z" />
        <path className="jf-plate p2" d="M34 74 L66 84 L74 132 L52 160 L36 122 Z" />
        <path className="jf-plate p2" d="M166 74 L134 84 L126 132 L148 160 L164 122 Z" />
        <path className="jf-plate p3" d="M80 150 L100 142 L120 150 L126 176 L100 196 L74 176 Z" />
        {/* seams and circuit lines */}
        <path className="jf-seam" d="M100 18 L100 66 M66 84 L100 96 L134 84 M74 132 L100 142 L126 132 M100 196 L100 214" />
        <path className="jf-circuit" d="M22 92 H8 V70 M178 92 H192 V70 M40 168 L26 184 H10 M160 168 L174 184 H190" />
        {/* brow emblem */}
        <path className="jf-gem" d="M100 38 L108 48 L100 58 L92 48 Z" filter="url(#jfGlow)" />
        {/* eyes */}
        <g className="jf-eyes" filter="url(#jfGlow)">
          <path className="jf-eye l" d="M46 96 L86 100 L82 112 L52 108 Z" />
          <path className="jf-eye r" d="M154 96 L114 100 L118 112 L148 108 Z" />
          <ellipse className="jf-pupil l" cx="68" cy="104" rx="9" ry="4" fill="url(#jfEye)" />
          <ellipse className="jf-pupil r" cx="132" cy="104" rx="9" ry="4" fill="url(#jfEye)" />
        </g>
        {/* mouth: voice bars in a slit */}
        <path className="jf-slit" d="M70 160 L130 160 L124 172 L76 172 Z" />
        <g className="jf-mouth" filter="url(#jfGlow)">
          {BARS.map((i) => (
            <rect key={i} className="jf-bar" x={75 + i * 4.6} y={162} width={2.6} height={8} rx={1.2}
              style={{ animationDelay: `${-((i * 137) % 600)}ms`, ["--amp" as string]: String(0.35 + (((i * 7) % 11) / 11) * 0.65) }} />
          ))}
        </g>
      </svg>
    </button>
  );
}
