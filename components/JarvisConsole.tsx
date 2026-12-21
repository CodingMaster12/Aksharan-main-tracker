"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type Anthropic from "@anthropic-ai/sdk";
import HoloFigure from "./HoloFigure";
import ImageHolo from "./ImageHolo";
import { setLook, useLook } from "@/lib/appearance";
import { supabase } from "@/lib/supabase";
import { canListen, canSpeak, currentVoice, listen, listenForCommand, onlyBasicVoices, setVoice, speak, stopSpeaking, voiceList } from "@/lib/speech";
import { jarvis, useJarvis } from "@/lib/jarvisStore";
import { ExecEnv, PlanStep, PlannerData, PlannerSetters, describeCall, runTool, snapshot } from "@/lib/jarvisExec";
import type { Section } from "@/lib/jarvisTools";

const YES = /\b(yes|yeah|yep|yup|sure|confirm(ed)?|do it|go ahead|go for it|proceed|correct|that'?s right|sounds good|perfect|ok(ay)?|affirmative|please do)\b/i;
const NO = /\b(no|nope|cancel|stop|don'?t|do not|never ?mind|forget it|abort)\b/i;
const REVISE = /^\s*(?:no[,.]?\s*)?(?:revise|change( it)?|actually|instead|wait|make it|edit)\b[\s,:.-]*/i;
const MAX_TURNS = 10;     // fresh conversation after this many rounds
const IDLE_RESET = 10 * 60_000;
const TAB_FOR: Record<Section, string> = {
  events: "calendar", appointments: "appointments", todos: "tasks", habits: "habits", projects: "projects", folders: "folders",
};
const ACTION: Record<string, string> = {
  add_event: "Adding event", add_appointment: "Booking appointment", add_todo: "Adding task", add_habit: "Adding habit",
  add_project: "Saving project", add_folder: "Creating folder", add_folder_item: "Adding to folder", update_folder_item: "Updating folder task",
  add_journal_entry: "Writing journal entry", add_folder_link: "Saving link", set_todo_done: "Updating task",
  log_habit: "Logging habit", update_item: "Updating", delete_item: "Deleting", open_tab: "Opening",
};

type Decision = { kind: "go" } | { kind: "cancel" } | { kind: "revise"; text: string };
type Plan = { understanding: string; steps: PlanStep[] };

/** Bigger words for short requests, smaller as you keep talking. */
const fitClass = (t: string) => (t.length < 50 ? "fs-xl" : t.length < 120 ? "fs-l" : t.length < 240 ? "fs-m" : t.length < 480 ? "fs-s" : "fs-xs");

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
    const row = hit.closest(".appt, .event, li.todo, .habit-block, .project, .folder-tile, .journal-entry, .link-row, .tl-item, .mini-row, li") ?? hit.parentElement ?? hit;
    row.scrollIntoView({ behavior: "smooth", block: "center" });
    row.classList.remove("jv-flash");
    void (row as HTMLElement).offsetWidth;
    row.classList.add("jv-flash");
    setTimeout(() => row.classList.remove("jv-flash"), 3200);
  }, 450);
}

/** Read a spoken answer to "Shall I go ahead?". */
function parseAnswer(raw: string): Decision | "ask-revision" | null {
  const t = raw.replace(/[\s,]*\b(period|full stop)\b[\s.]*$/i, "").trim();
  if (!t) return null;
  const words = t.split(/\s+/).length;
  const rev = t.match(REVISE);
  if (rev) {
    const rest = t.slice(rev[0].length).trim();
    return rest.split(/\s+/).filter(Boolean).length >= 2 ? { kind: "revise", text: rest } : "ask-revision";
  }
  if (YES.test(t) && !NO.test(t) && words <= 6) return { kind: "go" };
  if (NO.test(t) && words <= 4) return { kind: "cancel" };
  if (words >= 3) return { kind: "revise", text: t };
  return null;
}

/**
 * J.A.R.V.I.S: summon it, say what you want, check its plan, and it does the
 * work on the right page while you watch, then tells you out loud.
 */
export default function JarvisConsole({ data, setters, navigate, openFolder }: {
  data: PlannerData; setters: PlannerSetters; navigate: (tab: string, date?: string) => void; openFolder: (id: string) => void;
}) {
  const { open, status, wake } = useJarvis();
  const look = useLook();
  const [lookErr, setLookErr] = useState("");
  const lookFile = useRef<HTMLInputElement>(null);
  const [heard, setHeard] = useState("");     // what you're saying right now
  const [you, setYou] = useState("");         // your last request
  const [reply, setReply] = useState("");     // J.A.R.V.I.S's answer
  const [doing, setDoing] = useState("");     // the action in progress
  const [steps, setSteps] = useState<string[]>([]);
  const [hud, setHud] = useState(false);      // page visible underneath while it works
  const [typed, setTyped] = useState("");
  const [confirmQ, setConfirmQ] = useState("");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [revising, setRevising] = useState(false);
  const [revision, setRevision] = useState("");
  const [hearing, setHearing] = useState(false);
  const [muted, setMuted] = useState(false);
  const [askFirst, setAskFirst] = useState(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceUri, setVoiceUri] = useState("");
  const [showVoices, setShowVoices] = useState(false);
  const history = useRef<Anthropic.MessageParam[]>([]);
  const turns = useRef(0);
  const lastUse = useRef(0);
  const stopListen = useRef<(() => void) | null>(null);
  const confirmResolve = useRef<((ok: boolean) => void) | null>(null);
  const decide = useRef<((d: Decision) => void) | null>(null);
  const busy = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const dataRef = useRef(data);
  dataRef.current = data;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const askRef = useRef(askFirst);
  askRef.current = askFirst;
  const hudRef = useRef(hud);
  hudRef.current = hud;

  useEffect(() => {
    setMuted(localStorage.getItem("jarvis-muted") === "1");
    setAskFirst(localStorage.getItem("jarvis-ask-first") !== "0");
    const load = () => { const v = voiceList(); setVoices(v); setVoiceUri(currentVoice()?.voiceURI ?? ""); };
    load();
    if (canSpeak()) window.speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => { if (canSpeak()) window.speechSynthesis.removeEventListener?.("voiceschanged", load); };
  }, []);
  // Keep the newest words in view as the transcript grows.
  useEffect(() => { const el = transcript.current; if (el) el.scrollTop = el.scrollHeight; }, [heard, you]);

  const cancelAutoClose = () => { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; } };
  const showText = (t: string) => {
    setHeard(t);
    setHearing(true);
    if (hearTimer.current) clearTimeout(hearTimer.current);
    hearTimer.current = setTimeout(() => setHearing(false), 700);
  };

  const close = useCallback(() => {
    cancelAutoClose();
    stopListen.current?.(); stopSpeaking();
    confirmResolve.current?.(false);
    decide.current?.({ kind: "cancel" });
    history.current = []; turns.current = 0;
    setHud(false); setDoing(""); setSteps([]); setHeard(""); setYou(""); setReply(""); setConfirmQ(""); setPlan(null); setRevising(false);
    jarvis.close();
  }, []);

  const say = useCallback(async (text: string) => {
    if (mutedRef.current) return;
    jarvis.setStatus("speaking");
    await speak(text);
  }, []);

  /** Listen across pauses until you say "period". `prefix` keeps what you said before. */
  const hear = useCallback((prefix = "") => new Promise<string>((resolve) => {
    stopSpeaking();
    jarvis.setStatus("listening");
    setHeard(prefix);
    stopListen.current = listenForCommand({
      onText: showText,
      onError: (m) => setReply(m),
      onDone: (t) => { stopListen.current = null; setHeard(""); setHearing(false); resolve(t); },
    }, undefined, undefined, prefix);
  }), []);

  /** One short spoken answer (stops at the first pause). */
  const hearOnce = useCallback(() => new Promise<string>((resolve) => {
    stopListen.current = listen({ onText: (x) => showText(x), onEnd: (x) => { stopListen.current = null; setHeard(""); setHearing(false); resolve(x); } });
  }), []);

  // Old-style spoken yes/no, only for deletes that weren't in an approved plan.
  const confirm = useCallback(async (q: string) => {
    jarvis.setStatus("confirm");
    setConfirmQ(q);
    const answer = new Promise<boolean>((r) => { confirmResolve.current = r; });
    (async () => {
      await say(q);
      if (!confirmResolve.current || !canListen()) return;
      jarvis.setStatus("confirm");
      const t = await hearOnce();
      if (confirmResolve.current) confirmResolve.current(YES.test(t) && !NO.test(t));
    })();
    const ok = await answer;
    confirmResolve.current = null;
    setConfirmQ("");
    jarvis.setStatus("thinking");
    return ok;
  }, [say, hearOnce]);
  const answerConfirm = (ok: boolean) => { stopListen.current?.(); confirmResolve.current?.(ok); };

  /** Start a revision: listen for what to change (or type it). */
  const startRevise = useCallback(async (spoken = true) => {
    stopListen.current?.(); stopSpeaking();
    setRevising(true); setRevision("");
    if (!spoken || !canListen()) { jarvis.setStatus("confirm"); return; }
    await say("What should I change?");
    if (!decide.current) return;
    const t = await hear();
    const waiting = decide.current as ((d: Decision) => void) | null; // may have changed while listening
    if (t && waiting) waiting({ kind: "revise", text: t });
    else if (waiting) jarvis.setStatus("confirm");
  }, [say, hear]);

  /** Show the plan and wait for Confirm, Revise or Cancel (by voice or click). */
  const review = useCallback(async (understanding: string, calls: Anthropic.ToolUseBlock[]): Promise<Decision> => {
    const shown = calls.map((c) => describeCall(c.name, c.input as Record<string, unknown>, dataRef.current)).filter((s) => !s.quiet);
    setPlan({ understanding, steps: shown });
    setRevising(false); setRevision("");
    setHud(false);
    jarvis.setStatus("confirm");
    const decision = new Promise<Decision>((r) => { decide.current = r; });
    (async () => {
      await say(`${understanding || "Here's my plan."} Shall I go ahead?`);
      for (let attempt = 0; attempt < 2 && decide.current && canListen(); attempt++) {
        jarvis.setStatus("confirm");
        const t = await hearOnce();
        if (!decide.current) return;
        const d = parseAnswer(t);
        if (d === "ask-revision") { startRevise(true); return; }
        if (d) { decide.current(d); return; }
      }
      if (decide.current) jarvis.setStatus("confirm"); // waits for a click
    })();
    const d = await decision;
    decide.current = null;
    stopListen.current?.(); stopSpeaking();
    setPlan(null); setRevising(false);
    jarvis.setStatus("thinking");
    return d;
  }, [say, hearOnce, startRevise]);
  const choose = (d: Decision) => decide.current?.(d);

  const ask = useCallback(async (text: string): Promise<void> => {
    if (!text.trim() || busy.current) return;
    busy.current = true;
    cancelAutoClose();
    setYou(text); setReply(""); setSteps([]); setDoing(""); setHud(false); setPlan(null);
    jarvis.setStatus("thinking");
    if (Date.now() - lastUse.current > IDLE_RESET || turns.current >= MAX_TURNS) { history.current = []; turns.current = 0; }
    lastUse.current = Date.now();
    const msgs = history.current;
    msgs.push({ role: "user", content: `<planner>\n${snapshot(dataRef.current)}\n</planner>\n\n${text}` });

    let approved = !askRef.current;
    const env: ExecEnv = {
      data: () => dataRef.current, set: setters,
      confirm: (q) => (approved && askRef.current ? Promise.resolve(true) : confirm(q)),
      navigate: (tab, date) => { setHud(true); navigate(tab, date); },
      openFolder: (id) => { setHud(true); openFolder(id); },
      touched: (section, label, date) => {
        setHud(true);
        if (section !== "folders") navigate(TAB_FOR[section], section === "events" ? date : undefined);
        else if (!location.hash.startsWith("#folder/")) navigate("folders");
        highlight(label);
      },
    };
    let answer = "";
    try {
      const { data: { session } } = await supabase.auth.getSession();
      for (let round = 0; round < 8; round++) {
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

        // Changes wait for your go-ahead. Just looking things up doesn't.
        if (!approved && calls.some((c) => c.name !== "open_tab")) {
          const d = await review(said, calls);
          if (d.kind === "cancel") {
            answer = "Cancelled. Nothing was changed.";
            history.current = []; turns.current = 0;
            break;
          }
          if (d.kind === "revise") {
            setYou(d.text); setSteps([]);
            msgs.push({ role: "user", content: [
              ...calls.map((c): Anthropic.ToolResultBlockParam => ({ type: "tool_result", tool_use_id: c.id, is_error: true, content: "Not done: the user revised the request." })),
              { type: "text", text: `Revision: ${d.text}` },
            ] });
            continue;
          }
          approved = true;
        }

        const results: Anthropic.ToolResultBlockParam[] = [];
        for (const c of calls) {
          const inp = c.input as Record<string, unknown>;
          const what = inp.title ?? inp.text ?? inp.name ?? inp.label;
          setDoing(`${ACTION[c.name] ?? "Working"}${what ? ": " + String(what).slice(0, 60) : ""}`);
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
        if (round === 7) answer = "That took more steps than I'd like. Please check the planner.";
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
    closeTimer.current = setTimeout(close, hudRef.current ? 4500 : 7000);
  }, [setters, confirm, navigate, openFolder, review, say, hear, close]);

  const talk = useCallback(async () => {
    if (busy.current) return;
    cancelAutoClose();
    if (stopListen.current) { stopListen.current(); return; }
    if (!canListen()) { setReply("This browser can't listen. Use Safari or Chrome, or type below."); return; }
    setReply(""); setSteps([]); setYou("");
    const t = await hear();
    if (t) ask(t); else { jarvis.setStatus("idle"); closeTimer.current = setTimeout(close, 1500); }
  }, [hear, ask, close]);

  useEffect(() => { if (open && wake) { setHud(false); talk(); } }, [wake]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        if (jarvis.get().open && !busy.current) { setHud(false); talk(); } else if (!jarvis.get().open) jarvis.summon();
      }
      if (e.key === "Escape" && jarvis.get().open) close();
      if (decide.current && !revising && e.key === "Enter" && (e.target as HTMLElement)?.tagName !== "INPUT") { e.preventDefault(); decide.current({ kind: "go" }); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [talk, close, revising]);

  if (!open) return null;
  const label = {
    idle: "STANDING BY", listening: "LISTENING", thinking: doing ? "WORKING" : "THINKING", speaking: "SPEAKING",
    confirm: plan ? (revising ? "WHAT SHOULD I CHANGE?" : "CONFIRM MY PLAN") : "AWAITING CONFIRMATION",
  }[status];
  const faceClick = () => { if (plan) return; setHud(false); talk(); };
  const words = heard || you;
  const pickVoice = (uri: string) => {
    setVoice(uri); setVoiceUri(uri);
    const v = voices.find((x) => x.voiceURI === uri);
    speak(`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}. J.A.R.V.I.S at your service${v ? `, speaking as ${v.name.replace(/\s*\(.*\)/, "")}` : ""}.`);
  };

  const confirmButtons = confirmQ && !plan ? (
    <div className="jv-confirm">
      <button className="pill-btn solid jv-yes" onClick={() => answerConfirm(true)}>Yes, delete</button>
      <button className="ghost-btn lg" onClick={() => answerConfirm(false)}>No, keep it</button>
    </div>
  ) : null;

  const planCard = plan ? (
    <div className="jv-plan" role="group" aria-label="J.A.R.V.I.S plan">
      <div className="jv-plan-head mono"><span>MY UNDERSTANDING</span><span>{plan.steps.length} ACTION{plan.steps.length === 1 ? "" : "S"}</span></div>
      <div className="jv-plan-sum">{plan.understanding || "Here's what I'm about to do."}</div>
      <ol className="jv-plan-steps">
        {plan.steps.map((s, i) => (
          <li key={i} className={s.danger ? "danger" : ""} style={{ animationDelay: `${i * 70}ms` }}>
            <span className="jv-step-icon mono">{s.icon}</span><span>{s.text}</span>
          </li>
        ))}
      </ol>
      {revising ? (
        <form className="jv-revise" onSubmit={(e) => { e.preventDefault(); if (revision.trim()) { stopListen.current?.(); choose({ kind: "revise", text: revision.trim() }); } }}>
          <input className="field" autoFocus placeholder={heard ? heard : "Say or type what to change…"} value={revision} onChange={(e) => setRevision(e.target.value)} />
          <button className="pill-btn solid" type="submit" disabled={!revision.trim()}>Send</button>
          <button className="ghost-btn" type="button" onClick={() => { stopListen.current?.(); setRevising(false); jarvis.setStatus("confirm"); }}>Back</button>
        </form>
      ) : (
        <div className="jv-plan-actions">
          <button className="jv-act go" onClick={() => choose({ kind: "go" })}><span>✓</span>Confirm</button>
          <button className="jv-act rev" onClick={() => startRevise(true)}><span>✎</span>Revise</button>
          <button className="jv-act stop" onClick={() => choose({ kind: "cancel" })}><span>✕</span>Cancel</button>
        </div>
      )}
      <div className="jv-plan-hint mono">{revising ? "SAY THE CHANGE, THEN “PERIOD”" : "SAY “YES”, “REVISE …” OR “CANCEL” · ↵ CONFIRMS"}</div>
    </div>
  ) : null;

  return (
    <div className={`jv s-${status} ${hud ? "hud" : "full"} ${plan ? "has-plan" : ""}`} role="dialog" aria-label="J.A.R.V.I.S">
      <div className="jv-frame" aria-hidden><span /><span /><span /><span /></div>

      {!hud && (
        <div className="jv-stage" onClick={(e) => { if (e.target === e.currentTarget && status === "idle") close(); }}>
          <div className="jv-top mono">
            <span><span className="dot blue" /> J.A.R.V.I.S · ONLINE</span>
            <span className="jv-top-r">
              <button className={`ghost-btn jv-small ${askFirst ? "on" : ""}`} title="Show my plan and wait for your OK before changing anything"
                onClick={() => { const v = !askFirst; setAskFirst(v); localStorage.setItem("jarvis-ask-first", v ? "1" : "0"); }}>{askFirst ? "CONFIRM FIRST: ON" : "CONFIRM FIRST: OFF"}</button>
              <button className="ghost-btn jv-small" onClick={() => lookFile.current?.click()} title="Use your own image for J.A.R.V.I.S (or drop one on it)">{look.jarvis ? "CHANGE LOOK" : "USE MY IMAGE"}</button>
              {look.jarvis && <button className="ghost-btn jv-small" onClick={() => setLook("jarvis", null).catch((e) => setLookErr(e.message))}>DEFAULT LOOK</button>}
              <input ref={lookFile} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) setLook("jarvis", f).then(() => setLookErr(""), (er) => setLookErr(er.message)); }} />
              <button className="ghost-btn jv-small" onClick={() => setShowVoices((s) => !s)}>VOICE</button>
              <button className="ghost-btn jv-small" onClick={() => { const m = !muted; setMuted(m); localStorage.setItem("jarvis-muted", m ? "1" : "0"); if (m) stopSpeaking(); }}>{muted ? "SOUND OFF" : "SOUND ON"}</button>
              <button className="ghost-btn jv-small" onClick={close}>ESC</button>
            </span>
          </div>
          {showVoices && (
            <div className="jv-voices">
              <label className="mono">J.A.R.V.I.S VOICE
                <select className="field compact" value={voiceUri} onChange={(e) => pickVoice(e.target.value)}>
                  {voices.length === 0 && <option value="">No voices found</option>}
                  {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}{/premium|enhanced/i.test(v.name + v.voiceURI) ? " ★" : ""}</option>)}
                </select>
              </label>
              <button className="ghost-btn jv-small" onClick={() => pickVoice(voiceUri)}>PREVIEW</button>
              {onlyBasicVoices() && (
                <p className="jv-voice-tip">For a much richer voice, download a free Premium voice on your Mac: System Settings → Accessibility → Spoken Content → System voice → Manage Voices… → English → Jamie or Daniel (Premium). Then reload this page; I&apos;ll pick it automatically.</p>
              )}
            </div>
          )}

          <div className="jv-main">
            <div className="jv-face-col">
              <button className="jv-holo" onClick={faceClick}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) setLook("jarvis", f).then(() => setLookErr(""), (er) => setLookErr(er.message)); }} aria-label={status === "listening" ? "Stop listening" : "Talk to J.A.R.V.I.S"}>
                {look.jarvis
                  ? <ImageHolo src={look.jarvis} status={status} hearing={hearing} width={plan ? 270 : 340} height={plan ? 380 : 470} key={plan ? "s" : "l"} />
                  : <HoloFigure status={status} hearing={hearing} width={plan ? 260 : 330} height={plan ? 330 : 400} key={plan ? "s" : "l"} />}
              </button>
              {lookErr && <div className="look-err">{lookErr}</div>}
              <div className="jv-status mono">{label}{status === "listening" && heard ? " · SAY “PERIOD” TO SEND" : ""}</div>
            </div>

            <div className="jv-words">
              {words ? (
                <div className={`jv-transcript ${heard ? "live" : ""}`}>
                  <div className="jv-who mono">{heard ? "YOU · LIVE" : "YOU SAID"} <span>{words.split(/\s+/).filter(Boolean).length} WORDS</span></div>
                  <div className={`jv-said ${fitClass(words)}`} ref={transcript}>{words}{heard && <span className="jv-caret" />}</div>
                </div>
              ) : status === "listening"
                ? <div className="jv-prompt">How can I help? Say “period” when you’re done.</div>
                : !reply && !plan ? <div className="jv-prompt">Click my face or press ⌘J and tell me what you need.</div> : null}
              {planCard}
              {confirmQ && !plan && <div className="jv-reply">{confirmQ}</div>}
              {!plan && reply && <div className={`jv-reply ${fitClass(reply)}`}>{reply}</div>}
              {doing && <div className="jv-doing mono">▸ {doing.toUpperCase()}</div>}
              {!plan && steps.map((s, i) => <div key={i} className="jv-step mono">✓ {s}</div>)}
              {confirmButtons}
            </div>
          </div>

          {!plan && (
            <form className="jv-type" onSubmit={(e) => { e.preventDefault(); const t = typed; setTyped(""); stopListen.current?.(); ask(t); }}>
              <input className="field" placeholder="Or type what you need…" value={typed} onChange={(e) => setTyped(e.target.value)} />
              <button className="pill-btn solid" type="submit" disabled={!typed.trim()}>Go</button>
            </form>
          )}
        </div>
      )}

      {hud && (
        <div className="jv-hud">
          <button className="jv-holo mini" onClick={faceClick} aria-label="Talk to J.A.R.V.I.S">
            {look.jarvis ? <ImageHolo src={look.jarvis} status={status} hearing={hearing} width={70} height={92} /> : <HoloFigure status={status} hearing={hearing} width={70} height={84} />}
          </button>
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
