"use client";
// The Home emblem: a living golden energy sphere. A 3D lattice of glowing
// nodes and filaments turns around a burning core, crossed by tilted orbit
// rings with sparks, crackling arcs and drifting embers. Drawn on a canvas
// with additive light so overlapping strands glow.
import { useEffect, useRef } from "react";
import type { JarvisStatus } from "@/lib/jarvisStore";

type V3 = [number, number, number];
const GOLD = { core: "255,244,214", hot: "255,214,120", mid: "255,174,60", deep: "255,120,20" };
const TINT: Record<JarvisStatus | "hover", number> = { idle: 1, hover: 1.35, listening: 1.5, thinking: 1.7, speaking: 1.6, confirm: 1.3 };

function fibSphere(n: number): V3[] {
  const pts: V3[] = [];
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), t = g * i;
    pts.push([Math.cos(t) * r, y, Math.sin(t) * r]);
  }
  return pts;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export default function OrbCanvas({ status, hover, size = 340, lite = false }: { status: JarvisStatus; hover: boolean; size?: number; lite?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ status, hover });
  live.current = { status, hover };

  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = size * dpr; cv.height = size * dpr;
    ctx.scale(dpr, dpr);
    const C = size / 2, R = size * 0.3;

    // Lattice: each node links to its nearest neighbours.
    const nodes = fibSphere(150);
    const links: [number, number][] = [];
    nodes.forEach((p, i) => {
      const near = nodes.map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2] as const)
        .filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 3);
      near.forEach(([j]) => { if (i < j) links.push([i, j]); });
    });
    // Inner filaments: curved strands from the core out to the shell.
    const strands = Array.from({ length: 26 }, () => ({ to: Math.floor(Math.random() * nodes.length), bend: rnd(-0.6, 0.6), phase: rnd(0, 6.28), speed: rnd(0.6, 1.6) }));
    const rings = [
      { tiltX: 1.15, tiltZ: 0.35, r: 1.28, speed: 0.55, sparks: 3 },
      { tiltX: -0.6, tiltZ: -0.9, r: 1.42, speed: -0.4, sparks: 2 },
      { tiltX: 0.25, tiltZ: 1.25, r: 1.16, speed: 0.75, sparks: 2 },
    ];
    let arcs: { a: number; b: number; life: number; max: number }[] = [];
    const embers = Array.from({ length: 70 }, () => ({ a: rnd(0, 6.28), r: rnd(0.4, 1.9), y: rnd(-1, 1), v: rnd(0.1, 0.5), s: rnd(0.6, 2) }));

    let raf = 0, t = 0, last = performance.now(), energy = 1;
    const rotate = (p: V3, ay: number, ax: number): V3 => {
      const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
      const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy;
      const y = p[1] * cx - z * sx, z2 = p[1] * sx + z * cx;
      return [x, y, z2];
    };
    const proj = (p: V3, scale = R) => { const k = 2.6 / (2.6 - p[2] * 0.55); return [C + p[0] * scale * k, C + p[1] * scale * k, k] as const; };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { status: st, hover: hv } = live.current;
      const target = hv && st === "idle" ? TINT.hover : TINT[st];
      energy += (target - energy) * Math.min(1, dt * 3);
      t += dt * (0.55 + (energy - 1) * 0.9);
      const beat = st === "speaking" ? 0.5 + 0.5 * Math.abs(Math.sin(t * 9)) : st === "listening" ? 0.5 + 0.5 * Math.sin(t * 5) : 0.5 + 0.5 * Math.sin(t * 1.6);

      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, size, size);
      ctx.globalCompositeOperation = "lighter";

      // Outer haze and the burning core (skipped over a photo, which has its own).
      if (!lite) {
      const haze = ctx.createRadialGradient(C, C, R * 0.2, C, C, R * 1.9);
      haze.addColorStop(0, `rgba(${GOLD.mid},${0.22 * energy})`); haze.addColorStop(0.5, `rgba(${GOLD.deep},${0.08 * energy})`); haze.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = haze; ctx.fillRect(0, 0, size, size);
      const coreR = R * (0.34 + 0.06 * beat);
      const core = ctx.createRadialGradient(C, C, 0, C, C, coreR * 2.2);
      core.addColorStop(0, `rgba(${GOLD.core},1)`); core.addColorStop(0.18, `rgba(${GOLD.hot},${0.95})`);
      core.addColorStop(0.45, `rgba(${GOLD.mid},${0.45 * energy})`); core.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = core; ctx.beginPath(); ctx.arc(C, C, coreR * 2.2, 0, 6.29); ctx.fill();
      }
      const L = lite ? 0.45 : 1;

      const ay = t * 0.42, ax = 0.35 + Math.sin(t * 0.3) * 0.18;
      const breathe = 1 + 0.035 * Math.sin(t * 2.1) + 0.03 * (energy - 1) * beat;
      const P = nodes.map((n) => rotate([n[0] * breathe, n[1] * breathe, n[2] * breathe], ay, ax));
      const S = P.map((p) => proj(p));

      // Lattice lines (back faint, front bright).
      ctx.lineWidth = 0.8;
      for (const [i, j] of links) {
        const z = (P[i][2] + P[j][2]) / 2;
        const a = (0.1 + 0.42 * (z + 1) / 2) * energy * L;
        ctx.strokeStyle = `rgba(${z > 0 ? GOLD.hot : GOLD.mid},${Math.min(0.9, a)})`;
        ctx.beginPath(); ctx.moveTo(S[i][0], S[i][1]); ctx.lineTo(S[j][0], S[j][1]); ctx.stroke();
      }
      // Nodes.
      for (let i = 0; i < S.length; i++) {
        const z = P[i][2], a = 0.25 + 0.75 * (z + 1) / 2;
        const r = (0.7 + 1.6 * (z + 1) / 2) * (i % 9 === 0 ? 1.8 : 1);
        ctx.fillStyle = `rgba(${GOLD.core},${a * Math.min(1, energy) * L})`;
        ctx.beginPath(); ctx.arc(S[i][0], S[i][1], r, 0, 6.29); ctx.fill();
      }
      // Filaments pulsing from the core outward.
      ctx.lineWidth = 1.1;
      for (const s of strands) {
        const end = P[s.to], k = (Math.sin(t * s.speed * 2 + s.phase) + 1) / 2;
        const mid = rotate([nodes[s.to][0] * 0.45 + s.bend * 0.3, nodes[s.to][1] * 0.45 - s.bend * 0.2, nodes[s.to][2] * 0.45], ay, ax);
        const e = proj(end), m = proj(mid);
        ctx.strokeStyle = `rgba(${GOLD.hot},${(0.12 + 0.5 * k) * energy * 0.6 * L})`;
        ctx.beginPath(); ctx.moveTo(C, C); ctx.quadraticCurveTo(m[0], m[1], e[0], e[1]); ctx.stroke();
        // a bead of light travelling along it
        const u = (t * s.speed * 0.5 + s.phase) % 1;
        const bx = (1 - u) ** 2 * C + 2 * (1 - u) * u * m[0] + u * u * e[0], by = (1 - u) ** 2 * C + 2 * (1 - u) * u * m[1] + u * u * e[1];
        ctx.fillStyle = `rgba(${GOLD.core},${0.8 * Math.min(1, energy)})`;
        ctx.beginPath(); ctx.arc(bx, by, 1.6, 0, 6.29); ctx.fill();
      }
      // Tilted orbit rings with sparks.
      for (const rg of rings) {
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let k = 0; k <= 72; k++) {
          const a = (k / 72) * 6.283;
          let p: V3 = [Math.cos(a) * rg.r, 0, Math.sin(a) * rg.r];
          p = rotate(rotate(p, 0, rg.tiltX), t * 0.15, rg.tiltZ);
          const s = proj(p);
          if (k === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]);
        }
        ctx.strokeStyle = `rgba(${GOLD.mid},${0.28 * energy})`; ctx.stroke();
        for (let k = 0; k < rg.sparks; k++) {
          const a = t * rg.speed * 2 + (k * 6.283) / rg.sparks;
          for (let tail = 0; tail < 10; tail++) {
            const aa = a - tail * 0.045 * Math.sign(rg.speed);
            let p: V3 = [Math.cos(aa) * rg.r, 0, Math.sin(aa) * rg.r];
            p = rotate(rotate(p, 0, rg.tiltX), t * 0.15, rg.tiltZ);
            const s = proj(p);
            ctx.fillStyle = `rgba(${GOLD.core},${(1 - tail / 10) * 0.9})`;
            ctx.beginPath(); ctx.arc(s[0], s[1], 2.4 * (1 - tail / 12), 0, 6.29); ctx.fill();
          }
        }
      }
      // Crackling arcs between random nodes.
      if (Math.random() < dt * (2 + energy * 4)) arcs.push({ a: Math.floor(Math.random() * nodes.length), b: Math.floor(Math.random() * nodes.length), life: 0, max: rnd(0.15, 0.4) });
      arcs = arcs.filter((a) => (a.life += dt) < a.max);
      for (const a of arcs) {
        const A = S[a.a], B = S[a.b], f = 1 - a.life / a.max;
        ctx.strokeStyle = `rgba(${GOLD.core},${0.85 * f})`; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(A[0], A[1]);
        for (let k = 1; k < 7; k++) {
          const u = k / 7, jx = rnd(-7, 7), jy = rnd(-7, 7);
          ctx.lineTo(A[0] + (B[0] - A[0]) * u + jx + (C - (A[0] + B[0]) / 2) * Math.sin(u * 3.14) * 0.5, A[1] + (B[1] - A[1]) * u + jy + (C - (A[1] + B[1]) / 2) * Math.sin(u * 3.14) * 0.5);
        }
        ctx.lineTo(B[0], B[1]); ctx.stroke();
      }
      // Embers drifting outward.
      for (const e of embers) {
        e.a += dt * e.v * 0.6; e.r += dt * e.v * 0.18 * energy; if (e.r > 2) e.r = 0.45;
        const p = rotate([Math.cos(e.a) * e.r, e.y * 0.8, Math.sin(e.a) * e.r], ay * 0.4, ax);
        const s = proj(p), f = Math.max(0, 1 - (e.r - 0.45) / 1.55);
        ctx.fillStyle = `rgba(${GOLD.hot},${0.7 * f})`;
        ctx.beginPath(); ctx.arc(s[0], s[1], e.s * f + 0.3, 0, 6.29); ctx.fill();
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", vis); };
  }, [size, lite]);

  return <canvas ref={ref} className="orb-canvas" style={{ width: size, height: size }} aria-hidden />;
}
