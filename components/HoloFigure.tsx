"use client";
// J.A.R.V.I.S's body: a holographic wireframe suit of armour projected above
// an emitter. It sways and looks around, keeps breaking itself apart into
// flying fragments and regenerating, and reacts while you talk and while it
// speaks. Original design, drawn on a canvas with additive light.
import { useEffect, useRef } from "react";
import type { JarvisStatus } from "@/lib/jarvisStore";

type V3 = [number, number, number];
type Part = "head" | "torso" | "armL" | "armR" | "legs" | "core";
type Seg = { a: V3; b: V3; part: Part; dir: V3; dist: number; spin: number; hot: boolean; y: number };

const COLOR: Record<JarvisStatus, string> = {
  idle: "61,162,255", listening: "70,200,255", thinking: "150,120,255", speaking: "80,175,255", confirm: "255,190,90",
};
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const add = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const sub = (p: V3, q: V3): V3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const mul = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];
const norm = (p: V3): V3 => { const l = Math.hypot(...p) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };
const cross = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Build the armour as line segments. */
function buildModel(): Seg[] {
  const segs: Seg[] = [];
  const push = (a: V3, b: V3, part: Part, hot = false) => {
    const mid = mul(add(a, b), 0.5);
    const out = norm(add(sub(mid, [0, 0.2, 0]), [rnd(-0.6, 0.6), rnd(-0.3, 0.6), rnd(-0.6, 0.6)]));
    segs.push({ a, b, part, dir: out, dist: rnd(0.18, 0.85), spin: rnd(-3, 3), hot, y: mid[1] });
  };
  const poly = (pts: V3[], part: Part, closed = false, hot = false) => {
    for (let i = 0; i < pts.length - 1; i++) push(pts[i], pts[i + 1], part, hot);
    if (closed) push(pts[pts.length - 1], pts[0], part, hot);
  };
  // Ellipsoid shell with latitude rings and meridians (optionally squared off).
  const shell = (c: V3, r: V3, lat: number, lon: number, part: Part, sq = 1, cut = -Math.PI / 2) => {
    const pt = (phi: number, th: number): V3 => {
      const cp = Math.cos(phi), sp = Math.sin(phi);
      const f = (v: number) => Math.sign(v) * Math.abs(v) ** sq;
      return [c[0] + r[0] * f(cp) * f(Math.cos(th)), c[1] + r[1] * f(sp), c[2] + r[2] * f(cp) * f(Math.sin(th))];
    };
    for (let i = 1; i < lat; i++) {
      const phi = -Math.PI / 2 + (Math.PI * i) / lat;
      if (phi < cut) continue;
      const ring: V3[] = [];
      for (let j = 0; j < lon * 2; j++) ring.push(pt(phi, (j / (lon * 2)) * Math.PI * 2));
      poly(ring, part, true);
    }
    for (let j = 0; j < lon; j++) {
      const th = (j / lon) * Math.PI * 2, line: V3[] = [];
      for (let i = 0; i <= lat * 2; i++) { const phi = -Math.PI / 2 + (Math.PI * i) / (lat * 2); if (phi >= cut) line.push(pt(phi, th)); }
      poly(line, part);
    }
  };
  // Tapered tube between two points.
  const tube = (p0: V3, p1: V3, r0: number, r1: number, rings: number, sides: number, part: Part) => {
    const ax = norm(sub(p1, p0));
    const u = norm(cross(ax, Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(ax, u);
    const R: V3[][] = [];
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, c = add(p0, mul(sub(p1, p0), t)), r = r0 + (r1 - r0) * t, ring: V3[] = [];
      for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2; ring.push(add(c, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))); }
      R.push(ring); poly(ring, part, true);
    }
    for (let k = 0; k < sides; k++) poly(R.map((ring) => ring[k]), part);
  };

  // Helmet: squared shell, crest ridge, angled visor, cheek plates.
  shell([0, 0.84, 0], [0.165, 0.2, 0.185], 7, 8, "head", 0.8);
  poly([[0, 1.03, 0.07], [0, 1.04, -0.05], [0, 0.98, -0.16], [0, 0.86, -0.19]], "head");
  poly([[-0.13, 0.86, 0.15], [-0.04, 0.83, 0.185], [0, 0.8, 0.19], [0.04, 0.83, 0.185], [0.13, 0.86, 0.15]], "head", false, true);
  poly([[-0.12, 0.88, 0.152], [-0.05, 0.86, 0.18], [-0.02, 0.85, 0.186]], "head", false, true);
  poly([[0.12, 0.88, 0.152], [0.05, 0.86, 0.18], [0.02, 0.85, 0.186]], "head", false, true);
  poly([[-0.15, 0.78, 0.1], [-0.1, 0.7, 0.14], [0, 0.67, 0.16], [0.1, 0.7, 0.14], [0.15, 0.78, 0.1]], "head");
  poly([[-0.16, 0.82, 0.06], [-0.13, 0.72, 0.09]], "head"); poly([[0.16, 0.82, 0.06], [0.13, 0.72, 0.09]], "head");
  tube([0, 0.66, 0], [0, 0.57, 0], 0.075, 0.09, 2, 10, "torso");

  // Chest, abdomen, waist: a V-shaped torso that narrows to the waist.
  shell([0, 0.34, 0], [0.33, 0.24, 0.19], 6, 7, "torso", 0.85);
  shell([0, 0.02, 0], [0.2, 0.15, 0.14], 5, 7, "torso", 0.9);
  shell([0, -0.25, 0], [0.22, 0.1, 0.15], 4, 7, "legs", 0.8);
  // collar, pectoral plates, side contours (front and back), ab plates
  poly([[-0.22, 0.56, 0.06], [-0.1, 0.53, 0.13], [0, 0.5, 0.15], [0.1, 0.53, 0.13], [0.22, 0.56, 0.06]], "torso");
  for (const s of [-1, 1]) {
    poly([[s * 0.04, 0.47, 0.19], [s * 0.16, 0.46, 0.185], [s * 0.28, 0.4, 0.15], [s * 0.3, 0.28, 0.13], [s * 0.2, 0.2, 0.17], [s * 0.06, 0.22, 0.19]], "torso");
    for (const z of [0.07, -0.07]) poly([[s * 0.37, 0.5, z], [s * 0.34, 0.3, z * 1.2], [s * 0.25, 0.1, z * 1.4], [s * 0.2, -0.08, z * 1.5], [s * 0.21, -0.2, z * 1.6]], "torso");
    poly([[s * 0.3, 0.12, 0.12], [s * 0.18, -0.12, 0.13]], "torso");
  }
  const hex = (r: number, z: number): V3[] => Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; return [Math.cos(a) * r, 0.33 + Math.sin(a) * r, z]; });
  poly(hex(0.06, 0.2), "core", true, true); poly(hex(0.032, 0.205), "core", true, true);
  for (let i = 0; i < 3; i++) {
    const y = 0.1 - i * 0.075, w = 0.15 - i * 0.012;
    poly([[-w, y, 0.125], [-0.02, y - 0.01, 0.145], [0, y - 0.015, 0.147], [0.02, y - 0.01, 0.145], [w, y, 0.125]], "torso");
  }
  poly([[0, 0.12, 0.145], [0, -0.13, 0.14]], "torso");
  poly([[-0.2, -0.2, 0.12], [0, -0.3, 0.15], [0.2, -0.2, 0.12]], "legs");

  // Shoulder armour, arms, hands: close to the body, tapered like muscle.
  for (const s of [-1, 1]) {
    const part: Part = s < 0 ? "armL" : "armR";
    shell([s * 0.39, 0.47, 0], [0.13, 0.1, 0.13], 4, 6, part, 0.85, -0.2);
    poly([[s * 0.28, 0.55, 0.07], [s * 0.4, 0.59, 0.06], [s * 0.51, 0.5, 0.04]], part);
    poly([[s * 0.29, 0.52, 0.1], [s * 0.41, 0.55, 0.1], [s * 0.5, 0.46, 0.08]], part);
    tube([s * 0.41, 0.42, 0], [s * 0.46, 0.09, 0.02], 0.085, 0.068, 4, 8, part);
    shell([s * 0.465, 0.07, 0.02], [0.06, 0.055, 0.06], 3, 6, part);
    tube([s * 0.47, 0.04, 0.03], [s * 0.5, -0.27, 0.1], 0.078, 0.058, 4, 8, part);
    poly([[s * 0.43, -0.05, 0.1], [s * 0.47, -0.2, 0.15]], part);
    shell([s * 0.51, -0.35, 0.11], [0.048, 0.072, 0.045], 3, 6, part);
    for (let f = 0; f < 4; f++) poly([[s * (0.49 + f * 0.013), -0.41, 0.11 + f * 0.012], [s * (0.495 + f * 0.015), -0.47, 0.12 + f * 0.014]], part);
  }
  // Thighs (the projection fades out below).
  for (const s of [-1, 1]) {
    tube([s * 0.12, -0.32, 0], [s * 0.15, -0.95, 0.03], 0.115, 0.085, 5, 8, "legs");
    poly([[s * 0.06, -0.4, 0.11], [s * 0.1, -0.7, 0.1]], "legs");
  }
  return segs;
}

export default function HoloFigure({ status, hearing, width = 300, height = 380 }: {
  status: JarvisStatus; hearing: boolean; width?: number; height?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ status, hearing });
  live.current = { status, hearing };

  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = width * dpr; cv.height = height * dpr; ctx.scale(dpr, dpr);
    const segs = buildModel();
    const scale = height * 0.42, cx = width / 2, cy = height * 0.5;
    const motes = Array.from({ length: 40 }, () => ({ x: rnd(-0.6, 0.6), y: rnd(-1, 1.1), z: rnd(-0.4, 0.4), v: rnd(0.05, 0.2) }));
    const frags = Array.from({ length: 14 }, (_, i) => ({ r: rnd(0.55, 0.85), y: rnd(-0.6, 1), a: (i / 14) * 6.28, len: rnd(0.2, 0.6), sp: rnd(0.2, 0.6) * (i % 2 ? 1 : -1) }));
    let raf = 0, t = 0, last = performance.now(), glow = 1, color = COLOR[live.current.status];
    let cycleStart = 2.5; // first break-apart a few seconds in

    const rotY = (p: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
    const rotX = (p: V3, a: number, pivot: V3): V3 => {
      const q = sub(p, pivot), c = Math.cos(a), s = Math.sin(a);
      return add([q[0], q[1] * c - q[2] * s, q[1] * s + q[2] * c], pivot);
    };
    const rotYAt = (p: V3, a: number, pivot: V3): V3 => add(rotY(sub(p, pivot), a), pivot);

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      const { status: st, hearing: hr } = live.current;
      color = COLOR[st];
      const target = st === "idle" ? 1 : st === "speaking" ? 1.35 : st === "listening" ? (hr ? 1.5 : 1.25) : 1.3;
      glow += (target - glow) * Math.min(1, dt * 4);

      // Break-apart cycle: out, hold, rebuild. Thinking keeps it half apart.
      const PERIOD = st === "thinking" ? 4.5 : 10;
      let ph = (t - cycleStart) / PERIOD;
      if (ph >= 1) { cycleStart = t; ph = 0; }
      const out = (y: number) => {
        const d = (1 - (y + 1) / 2.1) * 0.12; // a sweep from head to waist
        if (st === "thinking") return 0.22 + 0.18 * Math.sin(t * 2.4 + y * 4);
        return ease((ph - 0.08 - d) / 0.14) * (1 - ease((ph - 0.42 - d) / 0.2));
      };
      const yaw = Math.sin(t * 0.32) * 0.55 + (st === "speaking" ? Math.sin(t * 1.3) * 0.08 : 0);
      const headYaw = Math.sin(t * 0.55 + 1) * 0.32;
      const bob = Math.sin(t * 1.3) * 0.012;
      const speakPulse = st === "speaking" ? 0.5 + 0.5 * Math.abs(Math.sin(t * 8)) : 0;

      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      // Emitter beam and base ring.
      const baseY = cy + 1.0 * scale;
      const beam = ctx.createLinearGradient(0, baseY, 0, baseY - scale * 2.1);
      beam.addColorStop(0, `rgba(${color},${0.22 * glow})`); beam.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(cx - scale * 0.18, baseY); ctx.lineTo(cx - scale * 0.75, baseY - scale * 2.1); ctx.lineTo(cx + scale * 0.75, baseY - scale * 2.1); ctx.lineTo(cx + scale * 0.18, baseY); ctx.fill();
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = `rgba(${color},${(0.5 - k * 0.14) * glow})`; ctx.lineWidth = 1.4 - k * 0.3;
        ctx.beginPath(); ctx.ellipse(cx, baseY, scale * (0.32 + k * 0.14 + 0.02 * Math.sin(t * 2 + k)), scale * (0.06 + k * 0.025), 0, 0, 6.29); ctx.stroke();
      }

      // Pose and project every segment, bucketed by brightness.
      const buckets: number[][] = [[], [], [], []];
      const hotList: number[] = [];
      const proj = (p: V3): [number, number, number] => { const k = 3 / (3 - p[2]); return [cx + p[0] * scale * k, cy - p[1] * scale * k, p[2]]; };
      const pose = (p: V3, s: Seg): V3 => {
        let q = p;
        if (s.part === "armL" || s.part === "armR") {
          const side = s.part === "armL" ? -1 : 1;
          q = rotX(q, Math.sin(t * 0.9 + side) * 0.12 - (st === "speaking" ? 0.08 * Math.sin(t * 2.2 + side) : 0), [side * 0.39, 0.45, 0]);
        }
        if (s.part === "head") q = rotYAt(q, headYaw, [0, 0.62, 0]);
        if (hr && st === "listening") q = add(q, mul(norm([q[0], 0, q[2]]), 0.018 * Math.sin(q[1] * 14 - t * 10)));
        return add(q, [0, bob, 0]);
      };
      const P: [number, number, number, number, number, number, number][] = [];
      for (const s of segs) {
        const f = out(s.y);
        let a = pose(s.a, s), b = pose(s.b, s);
        if (f > 0.001) {
          const off = mul(s.dir, f * s.dist), mid = mul(add(a, b), 0.5);
          const ang = f * s.spin, ha = sub(a, mid), hb = sub(b, mid);
          a = add(add(mid, off), rotY(ha, ang)); b = add(add(mid, off), rotY(hb, ang));
        }
        a = rotY(a, yaw); b = rotY(b, yaw);
        const A = proj(a), B = proj(b);
        const depth = ((A[2] + B[2]) / 2 + 0.4) / 0.8;
        const fade = s.y < -0.6 ? Math.max(0, 1 - (-0.6 - s.y) / 0.4) : 1;
        const regen = f > 0.02 && f < 0.98 ? 1 : 0;
        const level = Math.max(0, Math.min(3, Math.floor(depth * 3 * fade + regen)));
        P.push([A[0], A[1], B[0], B[1], level, fade, f]);
        const i = P.length - 1;
        if (s.hot) hotList.push(i); else buckets[level].push(i);
      }
      const ALPHA = [0.16, 0.32, 0.55, 0.85];
      for (let L = 0; L < 4; L++) {
        if (!buckets[L].length) continue;
        for (const [w, mulA] of [[3.2, 0.18], [1, 1]] as const) {
          ctx.lineWidth = w; ctx.strokeStyle = `rgba(${color},${Math.min(1, ALPHA[L] * mulA * glow)})`;
          ctx.beginPath();
          for (const i of buckets[L]) { const p = P[i]; ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); }
          ctx.stroke();
        }
      }
      // Eyes, visor and core burn white-hot.
      ctx.lineWidth = 2.2; ctx.strokeStyle = `rgba(220,245,255,${Math.min(1, 0.85 * glow + speakPulse * 0.3)})`;
      ctx.shadowColor = `rgba(${color},1)`; ctx.shadowBlur = 12 + speakPulse * 14;
      ctx.beginPath(); for (const i of hotList) { const p = P[i]; ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); } ctx.stroke();
      ctx.shadowBlur = 0;
      // Core glow follows the chest.
      const core = proj(rotY(add([0, 0.33, 0.2], [0, bob, 0]), yaw));
      const cr = scale * (0.13 + 0.05 * speakPulse + 0.02 * Math.sin(t * 3));
      const g = ctx.createRadialGradient(core[0], core[1], 0, core[0], core[1], cr);
      g.addColorStop(0, `rgba(235,250,255,${0.9 * Math.min(1.2, glow)})`); g.addColorStop(0.3, `rgba(${color},${0.55 * glow})`); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(core[0], core[1], cr, 0, 6.29); ctx.fill();
      // Joints and nodes sparkle where pieces are flying.
      for (let i = 0; i < P.length; i += 7) {
        const p = P[i]; if (p[6] < 0.05 && p[4] < 2) continue;
        ctx.fillStyle = `rgba(200,235,255,${0.5 * p[5]})`;
        ctx.beginPath(); ctx.arc(p[0], p[1], p[6] > 0.05 ? 1.6 : 1, 0, 6.29); ctx.fill();
      }
      // Orbiting HUD fragments and rising light motes.
      ctx.lineWidth = 1.2;
      for (const fr of frags) {
        fr.a += dt * fr.sp;
        ctx.strokeStyle = `rgba(${color},${0.35 * glow})`;
        ctx.beginPath();
        for (let k = 0; k <= 10; k++) {
          const a = fr.a + (k / 10) * fr.len;
          const p = proj(rotY([Math.cos(a) * fr.r, fr.y, Math.sin(a) * fr.r], 0));
          if (k === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();
      }
      for (const m of motes) {
        m.y += dt * m.v * (1 + (glow - 1) * 2); if (m.y > 1.15) { m.y = -1; m.x = rnd(-0.6, 0.6); }
        const p = proj(rotY([m.x, m.y, m.z], yaw * 0.3));
        ctx.fillStyle = `rgba(${color},${0.5 * (1 - Math.abs(m.y) / 1.2)})`;
        ctx.fillRect(p[0], p[1], 1.6, 1.6);
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", vis); };
  }, [width, height]);

  return <canvas ref={ref} className="holo-canvas" style={{ width, height }} aria-hidden />;
}
