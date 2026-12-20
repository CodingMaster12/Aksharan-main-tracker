"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { canListen, listen } from "@/lib/speech";

type Field = HTMLInputElement | HTMLTextAreaElement;
const TEXT_TYPES = new Set(["text", "search", "url", "email", ""]);

/** Text boxes that get a mic: plain text inputs and textareas, never passwords or the vault. */
function dictatable(el: Element | null): el is Field {
  if (!el) return false;
  if (el.closest("#vault, [data-no-dictation]")) return false;
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled;
  if (el instanceof HTMLInputElement) return TEXT_TYPES.has(el.type) && !el.readOnly && !el.disabled;
  return false;
}

/** Put text into a React-controlled field so its onChange fires. */
function insert(el: Field, base: string, start: number, end: number, spoken: string) {
  const before = base.slice(0, start), after = base.slice(end);
  const pad = before && !/\s$/.test(before) ? " " : "";
  let text = spoken;
  if (!before.trim() || /[.!?]\s*$/.test(before)) text = text.charAt(0).toUpperCase() + text.slice(1);
  const value = before + pad + text + after;
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  const caret = (before + pad + text).length;
  try { el.setSelectionRange(caret, caret); } catch { /* some input types don't support it */ }
}

/**
 * A floating mic that appears beside whichever text box you're typing in.
 * Click it, or press Option+Space, and talk: your words are typed into the box.
 */
export default function Dictation() {
  const [field, setField] = useState<Field | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [live, setLive] = useState(false);
  const [heard, setHeard] = useState("");
  const [err, setErr] = useState("");
  const stopRef = useRef<(() => void) | null>(null);
  const fieldRef = useRef<Field | null>(null);
  const supported = useRef(false);

  const place = useCallback(() => {
    const el = fieldRef.current;
    if (!el || !el.isConnected) { setPos(null); return; }
    const r = el.getBoundingClientRect();
    if (r.width < 60) { setPos(null); return; }
    const size = 28;
    setPos({ top: r.top + Math.min(r.height, 44) / 2 - size / 2, left: r.right - size - 6 });
  }, []);

  useEffect(() => {
    supported.current = canListen();
    if (!supported.current) return;
    const onIn = (e: FocusEvent) => {
      const el = e.target as Element;
      if (dictatable(el)) { fieldRef.current = el; setField(el); el.classList.add("has-mic"); place(); }
    };
    const onOut = (e: FocusEvent) => {
      const el = e.target as Element;
      setTimeout(() => {
        if (document.activeElement === el || stopRef.current) return;
        if (fieldRef.current === el) { el.classList.remove("has-mic"); fieldRef.current = null; setField(null); setPos(null); }
      }, 120);
    };
    const onMove = () => place();
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [place]);

  const stop = useCallback(() => { stopRef.current?.(); }, []);

  const start = useCallback(() => {
    const el = fieldRef.current;
    if (!el || stopRef.current) return;
    const base = el.value;
    const s = el.selectionStart ?? base.length, e = el.selectionEnd ?? base.length;
    setErr(""); setHeard(""); setLive(true);
    stopRef.current = listen({
      onText: (t) => { setHeard(t); if (t) insert(el, base, s, e, t); },
      onError: (m) => setErr(m),
      onEnd: () => {
        stopRef.current = null; setLive(false);
        setTimeout(() => setHeard(""), 900);
        if (el.isConnected) el.focus();
      },
    }, true);
    // Continuous mode: stop after a pause in speech.
    let last = "", quiet = 0;
    const tick = setInterval(() => {
      if (!stopRef.current) return clearInterval(tick);
      const now = el.value;
      quiet = now === last ? quiet + 1 : 0; last = now;
      if (quiet >= 5 && now !== base) { clearInterval(tick); stop(); } // ~2.5s of silence after speaking
    }, 500);
  }, [stop]);

  // Option+Space toggles dictation in the focused box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === "Space" && dictatable(document.activeElement)) {
        e.preventDefault();
        fieldRef.current = document.activeElement as Field;
        setField(fieldRef.current); place();
        if (stopRef.current) stop(); else start();
      }
      if (e.key === "Escape" && stopRef.current) stop();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [start, stop, place]);

  if (!field || !pos) return null;
  return (
    <>
      <button
        type="button"
        className={`dict-mic ${live ? "live" : ""}`}
        style={{ top: pos.top, left: pos.left }}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => (live ? stop() : start())}
        title={live ? "Stop dictation" : "Dictate (⌥ Space)"}
        aria-label={live ? "Stop dictation" : "Dictate into this box"}
      >
        <Icon name="mic" size={14} />
      </button>
      {(live || err || heard) && (
        <div className="dict-bubble mono" style={{ top: pos.top + 34, left: pos.left + 28 }}>
          {err ? <span className="t-red">{err}</span> : live ? <><span className="dict-dot" /> {heard ? "LISTENING…" : "SPEAK NOW"}</> : "✓ DONE"}
        </div>
      )}
    </>
  );
}
