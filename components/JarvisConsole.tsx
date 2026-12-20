"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type Anthropic from "@anthropic-ai/sdk";
import { Icon } from "./icons";
import { supabase } from "@/lib/supabase";
import { canListen, listen, speak, stopSpeaking } from "@/lib/speech";
import { jarvis, useJarvis } from "@/lib/jarvisStore";
import { ExecEnv, PlannerData, PlannerSetters, runTool, snapshot } from "@/lib/jarvisExec";

type Line = { who: "you" | "jarvis" | "sys"; text: string };
const YES = /\b(yes|yeah|yep|yup|sure|confirm|do it|go ahead|delete it|affirmative|please do)\b/i;
const NO = /\b(no|nope|cancel|stop|don't|do not|never ?mind|keep it)\b/i;
const MAX_TURNS = 8;     // fresh conversation after this many requests
const IDLE_RESET = 10 * 60_000;

/** The J.A.R.V.I.S voice console: push-to-talk, Claude does the thinking, macOS voice replies. */
export default function JarvisConsole({ data, setters, navigate }: {
  data: PlannerData; setters: PlannerSetters; navigate: (tab: string, date?: string) => void;
}) {
  const { open, status, wake } = useJarvis();
  const [lines, setLines] = useState<Line[]>([]);
  const [heard, setHeard] = useState("");
  const [typed, setTyped] = useState("");
  const [confirmQ, setConfirmQ] = useState("");
  const [muted, setMuted] = useState(false);
  const history = useRef<Anthropic.MessageParam[]>([]);
  const turns = useRef(0);
  const lastUse = useRef(0);
  const stopListen = useRef<(() => void) | null>(null);
  const confirmResolve = useRef<((ok: boolean) => void) | null>(null);
  const busy = useRef(false);
  const dataRef = useRef(data);
  dataRef.current = data;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => { setMuted(localStorage.getItem("jarvis-muted") === "1"); }, []);
  useEffect(() => { scroller.current?.scrollTo({ top: 1e6, behavior: "smooth" }); }, [lines, heard]);
  const add = (who: Line["who"], text: string) => setLines((l) => [...l.slice(-40), { who, text }]);

  const say = useCallback(async (text: string) => {
    if (mutedRef.current) return;
    jarvis.setStatus("speaking");
    await speak(text);
  }, []);

  /** Listen once; resolves with what was said ("" if nothing). */
  const hear = useCallback(() => new Promise<string>((resolve) => {
    stopSpeaking();
    jarvis.setStatus("listening");
    setHeard("");
    stopListen.current = listen({
      onText: (t) => setHeard(t),
      onError: (m) => add("sys", m),
      onEnd: (t) => { stopListen.current = null; setHeard(""); resolve(t); },
    });
  }), []);

  const confirm = useCallback(async (q: string) => {
    jarvis.setStatus("confirm");
    setConfirmQ(q);
    add("jarvis", q);
    const answer = new Promise<boolean>((r) => { confirmResolve.current = r; });
    (async () => {
      await say(q);
      if (!confirmResolve.current || !canListen()) return;
      jarvis.setStatus("confirm");
      const t = await new Promise<string>((resolve) => {
        stopListen.current = listen({ onText: (x) => setHeard(x), onEnd: (x) => { stopListen.current = null; setHeard(""); resolve(x); } });
      });
      if (t) add("you", t);
      if (confirmResolve.current) confirmResolve.current(YES.test(t) && !NO.test(t));
    })();
    const ok = await answer;
    confirmResolve.current = null;
    setConfirmQ("");
    jarvis.setStatus("thinking");
    return ok;
  }, [say]);
  const answerConfirm = (ok: boolean) => { stopListen.current?.(); confirmResolve.current?.(ok); };

  const ask = useCallback(async (text: string) => {
    if (!text.trim() || busy.current) return;
    busy.current = true;
    add("you", text);
    jarvis.setStatus("thinking");
    if (Date.now() - lastUse.current > IDLE_RESET || turns.current >= MAX_TURNS) { history.current = []; turns.current = 0; }
    lastUse.current = Date.now();
    const msgs = history.current;
    msgs.push({ role: "user", content: `<planner>\n${snapshot(dataRef.current)}\n</planner>\n\n${text}` });

    const env: ExecEnv = { data: () => dataRef.current, set: setters, confirm, navigate };
    let reply = "";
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
          reply = out.error === "missing_key"
            ? "My Claude key isn't set up yet. Add ANTHROPIC_API_KEY in Vercel, then redeploy."
            : out.error || "Something went wrong.";
          history.current = []; turns.current = 0;
          break;
        }
        const content = out.content as Anthropic.ContentBlock[];
        msgs.push({ role: "assistant", content: content as Anthropic.ContentBlockParam[] });
        const text = content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join(" ").trim();
        const calls = content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
        if (out.stop_reason !== "tool_use" || !calls.length) { reply = text || "Done."; break; }
        const results: Anthropic.ToolResultBlockParam[] = [];
        for (const c of calls) {
          try {
            const r = await runTool(c.name, c.input as Record<string, unknown>, env);
            results.push({ type: "tool_result", tool_use_id: c.id, content: r });
            if (c.name !== "open_tab" && !r.startsWith("The user said no")) add("sys", "✓ " + r.replace(/\. id \w+$/, ""));
          } catch (e) {
            results.push({ type: "tool_result", tool_use_id: c.id, content: (e as Error).message, is_error: true });
          }
        }
        jarvis.setStatus("thinking");
        // Give React a moment to apply changes so the next round sees them.
        await new Promise((r) => setTimeout(r, 60));
        msgs.push({ role: "user", content: results });
        if (round === 5) reply = "That took more steps than I'd like. Please check the planner.";
      }
    } catch {
      reply = "I can't reach the server. Check your connection.";
      history.current = []; turns.current = 0;
    }
    add("jarvis", reply);
    busy.current = false;
    await say(reply);
    if (!jarvis.get().open) return;
    // A question back means you're expected to answer: listen again.
    if (/\?\s*$/.test(reply) && canListen()) { const t = await hear(); if (t) { busy.current = false; return ask(t); } }
    jarvis.setStatus("idle");
  }, [setters, confirm, navigate, say, hear]);

  const talk = useCallback(async () => {
    if (busy.current) return;
    if (stopListen.current) { stopListen.current(); return; }
    if (!canListen()) { add("sys", "This browser can't listen. Use Safari or Chrome, or type below."); return; }
    const t = await hear();
    if (t) ask(t); else jarvis.setStatus("idle");
  }, [hear, ask]);

  // Summoned (emblem, mic button or ⌘J): start listening straight away.
  useEffect(() => { if (open && wake) talk(); }, [wake]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        if (jarvis.get().open && !busy.current) talk(); else jarvis.summon();
      }
      if (e.key === "Escape" && jarvis.get().open) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [talk]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => {
    stopListen.current?.(); stopSpeaking();
    confirmResolve.current?.(false);
    history.current = []; turns.current = 0;
    jarvis.close();
  };

  if (!open) return null;
  const label = { idle: "STANDING BY", listening: "LISTENING", thinking: "THINKING", speaking: "SPEAKING", confirm: "AWAITING CONFIRMATION" }[status];
  return (
    <div className="jc-backdrop" onClick={close}>
      <div className={`jc s-${status}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="J.A.R.V.I.S voice console">
        <div className="jc-head">
          <span className="mono jc-title"><span className="dot blue" /> J.A.R.V.I.S // VOICE</span>
          <div className="jc-head-r">
            <button className="ghost-btn jc-small" onClick={() => { const m = !muted; setMuted(m); localStorage.setItem("jarvis-muted", m ? "1" : "0"); if (m) stopSpeaking(); }}>
              {muted ? "🔇 Voice off" : "🔊 Voice on"}
            </button>
            <button className="ghost-btn jc-small" onClick={close} aria-label="Close">ESC</button>
          </div>
        </div>

        <button className="jc-orb" onClick={talk} aria-label={status === "listening" ? "Stop listening" : "Talk to J.A.R.V.I.S"}>
          <span className="jc-ring r1" /><span className="jc-ring r2" /><span className="jc-ring r3" />
          <span className="jc-core"><Icon name="mic" size={26} /></span>
        </button>
        <div className="jc-status mono">{label}</div>
        {heard && <div className="jc-heard">“{heard}”</div>}

        {confirmQ && (
          <div className="jc-confirm">
            <button className="pill-btn solid jc-yes" onClick={() => answerConfirm(true)}>Yes, delete</button>
            <button className="ghost-btn lg" onClick={() => answerConfirm(false)}>No, keep it</button>
          </div>
        )}

        <div className="jc-log" ref={scroller}>
          {lines.length === 0 && (
            <div className="jc-hints">
              <div className="mono jc-hint-title">TRY SAYING</div>
              <div>“What&apos;s on today?”</div>
              <div>“Add dentist Tuesday at 3”</div>
              <div>“Mark gym done”</div>
              <div>“Add buy milk to my weekly list”</div>
              <div>“Move my 4 o&apos;clock to Friday”</div>
            </div>
          )}
          {lines.map((l, i) => (
            <div key={i} className={`jc-line ${l.who}`}>
              {l.who !== "sys" && <span className="mono jc-who">{l.who === "you" ? "YOU" : "JARVIS"}</span>}
              <span>{l.text}</span>
            </div>
          ))}
        </div>

        <form className="jc-type" onSubmit={(e) => { e.preventDefault(); const t = typed; setTyped(""); ask(t); }}>
          <input className="field" placeholder="Or type a command…" value={typed} onChange={(e) => setTyped(e.target.value)} data-no-dictation />
          <button className="pill-btn solid" type="submit" disabled={!typed.trim()}>Send</button>
        </form>
        <div className="jc-foot mono">CLICK THE ORB OR PRESS ⌘J TO TALK · ESC TO CLOSE</div>
      </div>
    </div>
  );
}
