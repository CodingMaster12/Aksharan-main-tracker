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
// Free voices vary a lot. We rank them: the downloaded "Premium"/"Enhanced"
// Mac voices sound far richer than the default compact ones, then British
// male voices that suit J.A.R.V.I.S, then Chrome's online UK voice.
const GOOD_NAMES = /\b(jamie|daniel|oliver|arthur|malcolm|reed|evan|nathan|tom|aaron)\b/i;
function score(v: SpeechSynthesisVoice) {
  const id = `${v.name} ${v.voiceURI}`.toLowerCase();
  let s = 0;
  if (!v.lang.toLowerCase().startsWith("en")) return -100;
  if (id.includes("premium")) s += 40;
  else if (id.includes("enhanced") || id.includes("neural") || id.includes("natural")) s += 30;
  if (/google uk english male/i.test(v.name)) s += 22;
  if (v.lang === "en-GB") s += 12;
  if (GOOD_NAMES.test(v.name)) s += 8;
  if (/novelty|bells|bubbles|boing|cellos|whisper|zarvox|trinoids|bad news|good news|organ|wobble|jester|superstar|albert|fred|junior|ralph|kathy|grandma|grandpa|rocko|shelley|sandy|flo|eddy|reed/i.test(v.name) && !id.includes("premium") && !id.includes("enhanced")) s -= 30;
  if (v.localService) s += 1;
  return s;
}
/** English voices, best first. */
export function voiceList(): SpeechSynthesisVoice[] {
  if (!canSpeak()) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en")).sort((a, b) => score(b) - score(a));
}
/** True when the best voice available is a basic (compact) one. */
export const onlyBasicVoices = () => { const best = voiceList()[0]; return !best || score(best) < 30; };

let chosen: SpeechSynthesisVoice | null = null;
function pickVoice() {
  if (chosen) return chosen;
  const voices = voiceList();
  const pref = (localStorage.getItem("jarvis-voice") || "").toLowerCase();
  chosen = (pref && voices.find((v) => v.voiceURI.toLowerCase() === pref || v.name.toLowerCase() === pref)) || voices[0] || null;
  return chosen;
}
export function setVoice(uri: string) { localStorage.setItem("jarvis-voice", uri); chosen = null; }
export const currentVoice = () => (canSpeak() ? pickVoice() : null);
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
    // Slightly slower and lower than default: fuller and calmer.
    u.rate = 0.98;
    u.pitch = 0.9;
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

// ---- Hands-free commands: keep listening until you say "period" ----
// The spoken words always end a command. A bare "." is different: Safari adds
// one at every pause, so it only ends the command if you then stay quiet.
const END_WORD = /[\s,]*\b(?:period|full stop)\b[\s.]*$/i;
const END_DOT = /\.\s*$/;
const DOT_GRACE = 3500;
export type CommandHandlers = {
  onText: (text: string) => void;
  onDone: (command: string) => void;
  onError?: (message: string) => void;
};

/**
 * Listen across pauses and restarts until the speaker ends with "period"
 * (or "full stop"). Falls back to running the command after `quietMs` of
 * silence, and gives up with "" if nothing is said within `idleMs`.
 * Returns a function that stops listening and runs what was heard so far.
 */
export function listenForCommand({ onText, onDone, onError }: CommandHandlers, quietMs = 20000, idleMs = 25000, prefix = "") {
  const Ctor = recognitionCtor();
  if (!Ctor) { onError?.("This browser can't listen. Use Safari or Chrome."); onDone(""); return () => {}; }
  let committed = prefix;  // text from finished recognition sessions (or what you said before "keep talking")
  let live = "";           // text from the current session
  let finished = false;
  let rec: Rec | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const text = () => (committed + " " + live).replace(/\s+/g, " ").trim();
  const finish = () => {
    if (finished) return;
    finished = true;
    if (timer) clearTimeout(timer);
    try { rec?.abort(); } catch { /* already stopped */ }
    onDone(text().replace(END_WORD, "").trim());
  };
  const arm = () => {
    if (timer) clearTimeout(timer);
    const t = text();
    timer = setTimeout(finish, !t ? idleMs : END_DOT.test(t) ? DOT_GRACE : quietMs);
  };

  const start = () => {
    if (finished) return;
    const r = new Ctor();
    rec = r;
    r.lang = navigator.language || "en-US";
    r.continuous = true;
    r.interimResults = true;
    let sessionFinal = "";
    r.onresult = (e) => {
      if (finished) return;
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) sessionFinal += " " + res[0].transcript; else interim += " " + res[0].transcript;
      }
      live = sessionFinal + " " + interim;
      const t = text();
      onText(t.replace(END_WORD, "").trim());
      if (END_WORD.test(t)) return finish();
      arm();
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      onError?.(ERRORS[e.error] ?? `Speech error: ${e.error}`);
      if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") finish();
    };
    // Browsers end recognition on their own after a while: keep going.
    r.onend = () => { committed = text(); live = ""; if (!finished) setTimeout(start, 120); };
    try { r.start(); } catch { setTimeout(start, 300); }
  };
  arm();
  start();
  return finish;
}
