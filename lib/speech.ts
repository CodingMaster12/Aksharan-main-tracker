"use client";
// Free, built-in browser speech: recognition (Safari/Chrome) and macOS voices for replies.

type Rec = {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecCtor = new () => Rec;

function recognitionCtor(): RecCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
export const canListen = () => !!recognitionCtor();

export type ListenHandlers = {
  onText: (text: string, final: boolean) => void;
  onEnd?: (finalText: string) => void;
  onError?: (message: string) => void;
};

const ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access is blocked. Allow it in the browser's site settings.",
  "service-not-allowed": "Speech recognition is turned off. On a Mac, turn on Dictation in System Settings › Keyboard.",
  "no-speech": "I didn't hear anything.",
  "audio-capture": "No microphone was found.",
  network: "Speech recognition needs an internet connection.",
};

/** Listen until the speaker pauses. Returns a function that stops listening early. */
export function listen({ onText, onEnd, onError }: ListenHandlers, continuous = false) {
  const Ctor = recognitionCtor();
  if (!Ctor) { onError?.("This browser can't listen. Use Safari or Chrome."); onEnd?.(""); return () => {}; }
  const rec = new Ctor();
  rec.lang = navigator.language || "en-US";
  rec.continuous = continuous;
  rec.interimResults = true;
  let finalText = "";
  let ended = false;
  rec.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    onText((finalText + interim).trim(), !interim);
  };
  rec.onerror = (e) => { if (e.error !== "aborted") onError?.(ERRORS[e.error] ?? `Speech error: ${e.error}`); };
  rec.onend = () => { if (!ended) { ended = true; onEnd?.(finalText.trim()); } };
  try { rec.start(); } catch { onError?.("The microphone is busy."); }
  return () => { try { rec.stop(); } catch { /* already stopped */ } };
}

// ---- Speaking ----
let chosen: SpeechSynthesisVoice | null = null;
function pickVoice() {
  if (chosen) return chosen;
  const voices = window.speechSynthesis?.getVoices() ?? [];
  const pref = (localStorage.getItem("jarvis-voice") || "").toLowerCase();
  chosen =
    (pref && voices.find((v) => v.name.toLowerCase() === pref)) ||
    voices.find((v) => v.name === "Daniel" && v.lang.startsWith("en")) ||
    voices.find((v) => /daniel|arthur|oliver/i.test(v.name) && v.lang === "en-GB") ||
    voices.find((v) => v.lang === "en-GB") ||
    voices.find((v) => v.lang.startsWith("en") && v.localService) ||
    voices[0] || null;
  return chosen;
}
export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.addEventListener?.("voiceschanged", () => { chosen = null; });
}

/** Say `text` out loud. Resolves when finished (or stopped). */
export function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak() || !text.trim()) return resolve();
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[*_#`]/g, ""));
    const v = pickVoice();
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = 1.04;
    u.pitch = 0.95;
    let done = false;
    const finish = () => { if (!done) { done = true; clearInterval(keepAlive); resolve(); } };
    u.onend = finish;
    u.onerror = finish;
    // Chrome stops long utterances after ~15s unless nudged.
    const keepAlive = setInterval(() => { if (!synth.speaking) finish(); else { synth.pause(); synth.resume(); } }, 10_000);
    synth.speak(u);
  });
}
export const stopSpeaking = () => { if (canSpeak()) window.speechSynthesis.cancel(); };
