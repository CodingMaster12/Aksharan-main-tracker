"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { dayKey } from "@/lib/useStoredState";
import { Appointment, CalEvent, eventsOn } from "@/lib/types";

const LEAD_MIN = 15;
type Toast = { id: string; title: string; when: string; color: string };

/** While the site is open: a pop-up (and a Mac notification, if allowed) 15 minutes before each timed event or appointment. */
export default function Reminders({ events, appointments }: { events: CalEvent[]; appointments: Appointment[] }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("default");
  const fired = useRef<Set<string>>(new Set());

  useEffect(() => {
    setPerm(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
    try { fired.current = new Set(JSON.parse(sessionStorage.getItem("jarvis.reminded") || "[]")); } catch {}
  }, []);

  useEffect(() => {
    const check = () => {
      const now = new Date(); const k = dayKey(now);
      const items = [
        ...eventsOn(events, k).filter((e) => e.time).map((e) => ({ id: `e${e.id}${k}`, title: e.title, time: e.time, color: e.color })),
        ...appointments.filter((a) => a.date === k && a.time).map((a) => ({ id: `a${a.id}${k}${a.time}`, title: a.title + (a.location ? ` · ${a.location}` : ""), time: a.time, color: "#ff3d5e" })),
      ];
      for (const it of items) {
        const at = new Date(`${k}T${it.time}`);
        const mins = (at.getTime() - now.getTime()) / 60000;
        if (mins <= LEAD_MIN && mins > -1 && !fired.current.has(it.id)) {
          fired.current.add(it.id);
          sessionStorage.setItem("jarvis.reminded", JSON.stringify([...fired.current]));
          const when = mins < 1 ? "starting now" : `in ${Math.round(mins)} min`;
          setToasts((t) => [...t, { id: it.id, title: it.title, when, color: it.color }]);
          if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification(`J.A.R.V.I.S · ${when}`, { body: it.title });
        }
      }
    };
    check();
    const t = setInterval(check, 30_000);
    return () => clearInterval(t);
  }, [events, appointments]);

  const ask = async () => { if (typeof Notification !== "undefined") setPerm(await Notification.requestPermission()); };

  return (
    <>
      {perm === "default" && (
        <button className="mic-btn bell-btn" onClick={ask} title="Turn on Mac notifications for reminders" aria-label="Turn on reminders">🔔</button>
      )}
      {typeof document !== "undefined" && createPortal(<div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div className="toast" key={t.id} style={{ ["--c" as string]: t.color }}>
            <span className="mono toast-kind">REMINDER · {t.when.toUpperCase()}</span>
            <span className="toast-title">{t.title}</span>
            <button className="todo-del" aria-label="Dismiss" onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))}>×</button>
          </div>
        ))}
      </div>, document.body)}
    </>
  );
}
