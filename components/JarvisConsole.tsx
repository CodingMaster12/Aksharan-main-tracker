"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type Anthropic from "@anthropic-ai/sdk";
import { Icon } from "./icons";
import { supabase } from "@/lib/supabase";
import { canListen, listen, listenForCommand, speak, stopSpeaking } from "@/lib/speech";
import { jarvis, useJarvis } from "@/lib/jarvisStore";
import { ExecEnv, PlannerData, PlannerSetters, runTool, snapshot } from "@/lib/jarvisExec";
import type { Section } from "@/lib/jarvisTools";

const YES = /\b(yes|yeah|yep|yup|sure|confirm|do it|go ahead|delete it|affirmative|please do)\b/i;
const NO = /\b(no|nope|cancel|stop|don't|do not|never ?mind|keep it)\b/i;
const MAX_TURNS = 8;      // fresh conversation after this many requests
const IDLE_RESET = 10 * 60_000;
const TAB_FOR: Record<Section, string> = {
  events: "calendar", appointments: "appointments", todos: "tasks", habits: "habits", projects: "projects", folders: "folders",
};
const ACTION: Record<string, string> = {
  add_event: "Adding event", add_appointment: "Booking appointment", add_todo: "Adding task", add_habit: "Adding habit",
  add_project: "Saving project", add_folder: "Creating folder", add_folder_item: "Adding to folder", set_todo_done: "Updating task",
  log_habit: "Logging habit", update_item: "Updating", delete_item: "Deleting", open_tab: "Opening",
};

/** Flash the row on screen that shows `label`, once the page has re-rendered. */
function highlight(label: string) {
  const want = label.trim().toLowerCase();
  if (!want) return;
  setTimeout(() => {
    const main = document.querySelector(".main");
    if (!main) return;
    let hit: Element | null = null;
    for (const el of Array.from(main.querySelectorAll("input, textarea, li, span, div, button"))) {
      const v = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value : el.children.length ? "" : el.textContent ?? "";
      if (v.trim().toLowerCase() === want) { hit = el; break; }
    }
    if (!hit) return;
    const row = hit.closest(".appt, .event, li.todo, .habit-block, .project, .folder, .tl-item, .mini-row, li") ?? hit.parentElement ?? hit;
    row.scrollIntoView({ behavior: "smooth", block: "center" });
    row.classList.remove("jv-flash");
    void (row as HTMLElement).offsetWidth;
    row.classList.add("jv-flash");
    setTimeout(() => row.classList.remove("jv-flash"), 3200);
  }, 450);
}

/**
 * J.A.R.V.I.S: summon it, say what you want, and it takes over the screen,
 * does the work on the right page while you watch, and tells you out loud.
 */
export default function JarvisConsole({ data, setters, navigate }: {
  data: PlannerData; setters: PlannerSetters; navigate: (tab: string, date?: string) => void;
}) {
  const { open, status, wake } = useJarvis();
  const [heard, setHeard] = useState("");     // what you're saying right now
  const [you, setYou] = useState("");         // your last request
  const [reply, setReply] = useState("");     // J.A.R.V.I.S's answer
  const [doing, setDoing] = useState("");     // the action in progress
  const [steps, setSteps] = useState<string[]>([]);
  const [hud, setHud] = useState(false);      // page visible underneath while it works
  const [typed, setTyped] = useState("");
  const [confirmQ, setConfirmQ] = useState("");
  const [muted, setMuted] = useState(false);
  const history = useRef<Anthropic.MessageParam[]>([]);
  const turns = useRef(0);
  const lastUse = useRef(0);
  const stopListen = useRef<(() => void) | null>(null);
  const confirmResolve = useRef<((ok: boolean) => void) | null>(null);
  const busy = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const hudRef = useRef(hud);
  hudRef.current = hud;

  useEffect(() => { setMuted(localStorage.getItem("jarvis-muted") === "1"); }, []);
  const cancelAutoClose = () => { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; } };

  const close = useCallback(() => {
    cancelAutoClose();
    stopListen.current?.(); stopSpeaking();
    confirmResolve.current?.(false);
    history.current = []; turns.current = 0;
    setHud(false); setDoing(""); setSteps([]); setHeard(""); setYou(""); setReply(""); setConfirmQ("");
    jarvis.close();
  }, []);

  const say = useCallback(async (text: string) => {
    if (mutedRef.current) return;
    jarvis.setStatus("speaking");
    await speak(text);
  }, []);

  const hear = useCallback(() => new Promise<string>((resolve) => {
    stopSpeaking();
    jarvis.setStatus("listening");
    setHeard("");
    // Keeps listening through pauses until you say "period".
    stopListen.current = listenForCommand({
      onText: (t) => setHeard(t),
      onError: (m) => setReply(m),
      onDone: (t) => { stopListen.current = null; setHeard(""); resolve(t); },
    });
  }), []);

  const confirm = useCallback(async (q: string) => {
    jarvis.setStatus("confirm");
    setConfirmQ(q);
    const answer = new Promise<boolean>((r) => { confirmResolve.current = r; });
    (async () => {
      await say(q);
      if (!confirmResolve.current || !canListen()) return;
      jarvis.setStatus("confirm");
      const t = await new Promise<string>((resolve) => {
        stopListen.current = listen({ onText: (x) => setHeard(x), onEnd: (x) => { stopListen.current = null; setHeard(""); resolve(x); } });
      });
      if (confirmResolve.current) confirmResolve.current(YES.test(t) && !NO.test(t));
    })();
    const ok = await answer;
    confirmResolve.current = null;
    setConfirmQ("");
    jarvis.setStatus("thinking");
    return ok;
  }, [say]);
  const answerConfirm = (ok: boolean) => { stopListen.current?.(); confirmResolve.current?.(ok); };

  const ask = useCallback(async (text: string): Promise<void> => {
    if (!text.trim() || busy.current) return;
    busy.current = true;
    cancelAutoClose();
    setYou(text); setReply(""); setSteps([]); setDoing(""); setHud(false);
    jarvis.setStatus("thinking");
    if (Date.now() - lastUse.current > IDLE_RESET || turns.current >= MAX_TURNS) { history.current = []; turns.current = 0; }
    lastUse.current = Date.now();
    const msgs = history.current;
    msgs.push({ role: "user", content: `<planner>\n${snapshot(dataRef.current)}\n</planner>\n\n${text}` });

    const env: ExecEnv = {
      data: () => dataRef.current, set: setters, confirm,
      navigate: (tab, date) => { setHud(true); navigate(tab, date); },
      touched: (section, label, date) => { setHud(true); navigate(TAB_FOR[section], section === "events" ? date : undefined); highlight(label); },
    };
    let answer = "";
    try {
      const { data: { session } } = await supabase.auth.getSession();
      for (let round = 0; round < 6; round++) {
        turns.current++;
        const res = await fetch("/api/jarvis", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
          body: JSON.stringify({ messages: msgs }),
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) {
          answer = out.error === "missing_key"
            ? "My Claude key isn't set up yet. Add ANTHROPIC_API_KEY in Vercel, then redeploy."
            : out.error || "Something went wrong.";
          history.current = []; turns.current = 0;
          break;
        }
        const content = out.content as Anthropic.ContentBlock[];
        msgs.push({ role: "assistant", content: content as Anthropic.ContentBlockParam[] });
        const said = content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join(" ").trim();
        const calls = content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
        if (out.stop_reason !== "tool_use" || !calls.length) { answer = said || "Done."; break; }
        const results: Anthropic.ToolResultBlockParam[] = [];
        for (const c of calls) {
          const inp = c.input as Record<string, unknown>;
          const what = inp.title ?? inp.text ?? inp.name;
          setDoing(`${ACTION[c.name] ?? "Working"}${what ? ": " + String(what) : ""}`);
          try {
            const r = await runTool(c.name, inp, env);
            results.push({ type: "tool_result", tool_use_id: c.id, content: r });
            if (c.name !== "open_tab" && !r.startsWith("The user said no")) setSteps((s) => [...s, r.replace(/\. id \w+$/, "")]);
          } catch (e) {
            results.push({ type: "tool_result", tool_use_id: c.id, content: (e as Error).message, is_error: true });
          }
        }
        setDoing("");
        jarvis.setStatus("thinking");
        await new Promise((r) => setTimeout(r, 60)); // let the page update before the next round
        msgs.push({ role: "user", content: results });
        if (round === 5) answer = "That took more steps than I'd like. Please check the planner.";
      }
    } catch {
      answer = "I can't reach the server. Check your connection.";
      history.current = []; turns.current = 0;
    }
    setReply(answer);
    busy.current = false;
    await say(answer);
    if (!jarvis.get().open) return;
    if (/\?\s*$/.test(answer) && canListen()) { const t = await hear(); if (t) return ask(t); }
    jarvis.setStatus("idle");
    // Job done: hand the screen back after a moment.
    closeTimer.current = setTimeout(close, hudRef.current ? 4000 : 6000);
  }, [setters, confirm, navigate, say, hear, close]);

  const talk = useCallback(async () => {
    if (busy.current) return;
    cancelAutoClose();
    if (stopListen.current) { stopListen.current(); return; }
    if (!canListen()) { setReply("This browser can't listen. Use Safari or Chrome, or type below."); return; }
    const t = await hear();
    if (t) ask(t); else { jarvis.setStatus("idle"); closeTimer.current = setTimeout(close, 1500); }
  }, [hear, ask, close]);

  useEffect(() => { if (open && wake) { setHud(false); talk(); } }, [wake]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        if (jarvis.get().open && !busy.current) { setHud(false); talk(); } else jarvis.summon();
      }
      if (e.key === "Escape" && jarvis.get().open) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [talk, close]);

  if (!open) return null;
  const label = { idle: "STANDING BY", listening: "LISTENING", thinking: doing ? "WORKING" : "THINKING", speaking: "SPEAKING", confirm: "AWAITING CONFIRMATION" }[status];
  const orb = (size: number) => (
    <button className="jv-orb" style={{ width: size, height: size }} onClick={() => { setHud(false); talk(); }} aria-label={status === "listening" ? "Stop listening" : "Talk to J.A.R.V.I.S"}>
      <span className="jv-ring r1" /><span className="jv-ring r2" /><span className="jv-ring r3" />
      <span className="jv-core"><Icon name="mic" size={Math.max(16, Math.round(size / 7))} /></span>
    </button>
  );
  const confirmButtons = confirmQ ? (
    <div className="jv-confirm">
      <button className="pill-btn solid jv-yes" onClick={() => answerConfirm(true)}>Yes, delete</button>
      <button className="ghost-btn lg" onClick={() => answerConfirm(false)}>No, keep it</button>
    </div>
  ) : null;

  return (
    <div className={`jv s-${status} ${hud ? "hud" : "full"}`} role="dialog" aria-label="J.A.R.V.I.S">
      <div className="jv-frame" aria-hidden><span /><span /><span /><span /></div>

      {!hud && (
        <div className="jv-stage" onClick={(e) => { if (e.target === e.currentTarget && status === "idle") close(); }}>
          <div className="jv-top mono">
            <span><span className="dot blue" /> J.A.R.V.I.S · ONLINE</span>
            <span className="jv-top-r">
              <button className="ghost-btn jv-small" onClick={() => { const m = !muted; setMuted(m); localStorage.setItem("jarvis-muted", m ? "1" : "0"); if (m) stopSpeaking(); }}>{muted ? "VOICE OFF" : "VOICE ON"}</button>
              <button className="ghost-btn jv-small" onClick={close}>ESC</button>
            </span>
          </div>
          {orb(220)}
          <div className="jv-status mono">{label}{status === "listening" && heard ? " · SAY “PERIOD” TO SEND" : ""}</div>
          <div className="jv-words">
            {heard ? <div className="jv-heard">“{heard}”</div>
              : confirmQ ? <div className="jv-reply">{confirmQ}</div>
              : reply ? <div className="jv-reply">{reply}</div>
              : you ? <div className="jv-you">“{you}”</div>
              : status === "listening" ? <div className="jv-prompt">How can I help? Say “period” when you’re done.</div>
              : <div className="jv-prompt">Click the orb or press ⌘J and tell me what you need.</div>}
            {doing && <div className="jv-doing mono">▸ {doing.toUpperCase()}</div>}
            {steps.map((s, i) => <div key={i} className="jv-step mono">✓ {s}</div>)}
          </div>
          {confirmButtons}
          <form className="jv-type" onSubmit={(e) => { e.preventDefault(); const t = typed; setTyped(""); ask(t); }}>
            <input className="field" placeholder="Or type what you need…" value={typed} onChange={(e) => setTyped(e.target.value)} />
            <button className="pill-btn solid" type="submit" disabled={!typed.trim()}>Go</button>
          </form>
        </div>
      )}

      {hud && (
        <div className="jv-hud">
          {orb(60)}
          <div className="jv-hud-text">
            <div className="jv-hud-label mono">J.A.R.V.I.S · {label}</div>
            <div className="jv-hud-main">
              {heard ? `“${heard}”` : confirmQ || doing || reply || (steps.length ? steps[steps.length - 1] : `“${you}”`)}
            </div>
          </div>
          {confirmButtons}
          <button className="ghost-btn jv-small" onClick={close}>DONE</button>
        </div>
      )}
    </div>
  );
}
