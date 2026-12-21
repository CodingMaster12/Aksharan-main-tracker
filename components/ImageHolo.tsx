"use client";
// J.A.R.V.I.S drawn from your own image: it floats and turns slightly, keeps
// shattering into glowing tiles and reassembling, glitches as it "adapts",
// and its brightest spots (the eyes) flare while it speaks or listens.
import { useEffect, useRef } from "react";
import type { JarvisStatus } from "@/lib/jarvisStore";

const RIM: Record<JarvisStatus, string> = {
  idle: "120,200,255", listening: "120,230,255", thinking: "170,140,255", speaking: "140,215,255", confirm: "255,200,110",
};
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Find the two brightest blue-white spots in the top half (usually the eyes). */
function findEyes(img: HTMLImageElement): [number, number][] {
  const W = 72, H = Math.round((img.height / img.width) * W);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data;
  const hits: [number, number][] = [];
  for (let y = Math.round(H * 0.15); y < H * 0.6; y++) for (let i = 0; i < W; i++) {
    const o = (y * W + i) * 4, r = d[o], g = d[o + 1], b = d[o + 2];
    if (b > 225 && g > 200 && b - r > 25) hits.push([i, y]);
  }
  if (hits.length < 4) return [];
  const midX = hits.reduce((s, h) => s + h[0], 0) / hits.length;
  const groups = [hits.filter((h) => h[0] < midX), hits.filter((h) => h[0] >= midX)].filter((g) => g.length);
  return groups.map((g) => [g.reduce((s, h) => s + h[0], 0) / g.length / W, g.reduce((s, h) => s + h[1], 0) / g.length / H]);
}

export default function ImageHolo({ src, status, hearing, width = 300, height = 400 }: {
  src: string; status: JarvisStatus; hearing: boolean; width?: number; height?: number;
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
    const off = document.createElement("canvas"); off.width = cv.width; off.height = cv.height;
    const o = off.getContext("2d")!; o.scale(dpr, dpr);
    let raf = 0, stopped = false;
    const img = new Image();
    img.onload = () => {
      if (stopped) return;
      // Fit the image inside the canvas, leaving room for fragments to fly.
      const k = Math.min((width * 0.92) / img.width, (height * 0.96) / img.height);
      const dw = img.width * k, dh = img.height * k, dx = (width - dw) / 2, dy = (height - dh) / 2;
      const eyes = findEyes(img).map(([ex, ey]) => [dx + ex * dw, dy + ey * dh] as const);
      const T = Math.max(12, Math.round(dw / 22));
      const cols = Math.ceil(dw / T), rows = Math.ceil(dh / T);
      const tiles = Array.from({ length: cols * rows }, (_, i) => {
        const cx = i % cols, cy = Math.floor(i / cols);
        const x = dx + cx * T, y = dy + cy * T;
        const ang = Math.atan2(y + T / 2 - height / 2, x + T / 2 - width / 2) + rnd(-0.5, 0.5);
        return { sx: (cx * T) / k, sy: (cy * T) / k, x, y, vx: Math.cos(ang), vy: Math.sin(ang) - 0.25, dist: rnd(20, 110), spin: rnd(-2.5, 2.5), row: cy / rows };
      });
      let t = 0, last = performance.now(), glow = 1, cycle = 3;
      let glitch: { i: number; until: number; dx: number }[] = [];

      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
        const { status: st, hearing: hr } = live.current;
        const rim = RIM[st];
        glow += ((st === "speaking" ? 1.5 : hr ? 1.45 : st === "idle" ? 1 : 1.25) - glow) * Math.min(1, dt * 4);
        const PERIOD = st === "thinking" ? 5 : 11;
        let ph = (t - cycle) / PERIOD; if (ph >= 1) { cycle = t; ph = 0; }
        const f = (row: number) => {
          const d = row * 0.16;
          if (st === "thinking") return 0.18 + 0.12 * Math.sin(t * 2.2 + row * 6);
          return ease((ph - 0.06 - d) / 0.12) * (1 - ease((ph - 0.36 - d) / 0.18));
        };
        const float = Math.sin(t * 1.1) * 4, sway = Math.sin(t * 0.45) * 0.035;
        const pulse = st === "speaking" ? 0.5 + 0.5 * Math.abs(Math.sin(t * 9)) : hr ? 0.5 + 0.5 * Math.sin(t * 7) : 0.3 + 0.2 * Math.sin(t * 2);

        // 1) The figure, whole or in pieces, on an offscreen canvas.
        o.setTransform(dpr, 0, 0, dpr, 0, 0);
        o.globalCompositeOperation = "source-over";
        o.clearRect(0, 0, width, height);
        o.translate(width / 2, height / 2 + float); o.transform(1 - Math.abs(sway) * 0.6, sway * 0.25, 0, 1, 0, 0); o.translate(-width / 2, -height / 2);
        const anyOut = tiles.some((tl) => f(tl.row) > 0.002);
        if (!anyOut) o.drawImage(img, dx, dy, dw, dh);
        const flying: number[] = [];
        if (anyOut) tiles.forEach((tl, i) => {
          const a = f(tl.row);
          if (a < 0.002) { o.drawImage(img, tl.sx, tl.sy, T / k, T / k, tl.x, tl.y, T + 0.6, T + 0.6); return; }
          flying.push(i);
          o.save();
          o.globalAlpha = 1 - a * 0.55;
          o.translate(tl.x + T / 2 + tl.vx * tl.dist * a, tl.y + T / 2 + tl.vy * tl.dist * a);
          o.rotate(tl.spin * a); o.scale(1 - a * 0.35, 1 - a * 0.35);
          o.drawImage(img, tl.sx, tl.sy, T / k, T / k, -T / 2, -T / 2, T, T);
          o.restore();
        });
        // "Adapting" glitches: a few tiles slip sideways for a moment.
        if (Math.random() < dt * 3) glitch.push({ i: Math.floor(Math.random() * tiles.length), until: t + rnd(0.08, 0.25), dx: rnd(-8, 8) });
        glitch = glitch.filter((g) => g.until > t);
        for (const g of glitch) { const tl = tiles[g.i]; if (f(tl.row) < 0.01) o.drawImage(img, tl.sx, tl.sy, (T * 3) / k, T / k, tl.x + g.dx, tl.y, T * 3, T); }
        // Soft edges so it melts into the dark.
        o.setTransform(dpr, 0, 0, dpr, 0, 0);
        o.globalCompositeOperation = "destination-in";
        // Elliptical fade that reaches zero before every edge, so no panel shows.
        o.save();
        o.translate(dx + dw / 2, dy + dh * 0.47);
        o.scale(dw / 2, (dh / 2) * 1.05);
        const m = o.createRadialGradient(0, 0, 0, 0, 0, 1);
        m.addColorStop(0, "rgba(0,0,0,1)");
        m.addColorStop(0.55, "rgba(0,0,0,1)");
        m.addColorStop(0.78, "rgba(0,0,0,0.45)");
        m.addColorStop(0.96, "rgba(0,0,0,0)");
        o.fillStyle = m; o.fillRect(-4, -4, 8, 8);
        o.restore();

        // 2) Compose: figure, then light.
        ctx.globalCompositeOperation = "source-over";
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(off, 0, 0, width, height);
        ctx.globalCompositeOperation = "lighter";
        // glowing edges on flying tiles
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${rim},0.55)`;
        ctx.beginPath();
        for (const i of flying) {
          const tl = tiles[i], a = f(tl.row);
          if (a < 0.08) continue;
          const cx = tl.x + T / 2 + tl.vx * tl.dist * a, cy = tl.y + T / 2 + tl.vy * tl.dist * a + float, s = T * (1 - a * 0.35) / 2;
          ctx.rect(cx - s, cy - s, s * 2, s * 2);
        }
        ctx.stroke();
        // eyes flare
        for (const [ex, ey] of eyes) {
          const r = dw * (0.09 + 0.05 * pulse);
          const g = ctx.createRadialGradient(ex, ey + float, 0, ex, ey + float, r);
          g.addColorStop(0, `rgba(220,245,255,${0.55 * glow})`); g.addColorStop(0.35, `rgba(${rim},${0.35 * glow})`); g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey + float, r, 0, 6.29); ctx.fill();
        }
        // a light sweep across the armour
        const sx = ((t * 0.25) % 1.6 - 0.3) * width;
        const sw = ctx.createLinearGradient(sx - 60, 0, sx + 60, height * 0.3);
        sw.addColorStop(0, "rgba(255,255,255,0)"); sw.addColorStop(0.5, `rgba(255,230,190,${0.09 * glow})`); sw.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = sw; ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = "lighter";
        // floor glow
        const fl = ctx.createRadialGradient(width / 2, height * 0.98, 0, width / 2, height * 0.98, width * 0.55);
        fl.addColorStop(0, `rgba(${rim},${0.22 * glow})`); fl.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = fl; ctx.fillRect(0, height * 0.7, width, height * 0.3);
        if (!reduce) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    img.src = src;
    // (Browsers pause animation frames in background tabs on their own.)
    return () => { stopped = true; cancelAnimationFrame(raf); };
  }, [src, width, height]);

  return <canvas ref={ref} className="holo-canvas img" style={{ width, height }} aria-hidden />;
}
