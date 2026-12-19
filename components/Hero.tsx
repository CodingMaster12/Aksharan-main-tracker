"use client";
import { useEffect, useState } from "react";

const BARS = [22, 34, 46, 30, 52, 40, 60, 36, 48, 64, 44, 56, 34, 50, 38, 58, 42, 30, 20];

function greeting(h: number) {
  if (h < 5) return "Burning the midnight oil.";
  if (h < 12) return "Good morning.";
  if (h < 17) return "Good afternoon.";
  return "Good evening.";
}

export default function Hero({ stats }: { stats: { tasks: number; habits: string; events: number } }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const dateLine = now?.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) ?? "\u00a0";
  const time = now?.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) ?? "";

  return (
    <section className="hero">
      <div>
        <div className="eyebrow">{dateLine} {time && `· ${time}`}</div>
        <h1 className="display">
          {now ? greeting(now.getHours()) : "Welcome back."}<br />Here&apos;s your day.
        </h1>
        <p className="lead">
          Your whole life in one place: schedule, habits, to-dos and everything in motion.
          Voice control is on the way.
        </p>
        <div className="hero-stats">
          <div><div className="stat-num display coral">{stats.tasks}</div><div className="stat-label">open tasks</div></div>
          <div><div className="stat-num display cyan">{stats.habits}</div><div className="stat-label">habits today</div></div>
          <div><div className="stat-num display purple">{stats.events}</div><div className="stat-label">events today</div></div>
        </div>
      </div>
      <div className="orb-stage" aria-hidden>
        <div className="orb-glow" />
        <div className="orb" />
        <div className="wave">
          {BARS.map((h, i) => (
            <span key={i} style={{ height: h, animationDelay: `${(i % 7) * 0.13}s`, opacity: i === 9 ? 0.35 : 1 }} />
          ))}
        </div>
        <div className="voice-chip"><span className="dot-live" /> JARVIS voice · coming soon</div>
      </div>
    </section>
  );
}
