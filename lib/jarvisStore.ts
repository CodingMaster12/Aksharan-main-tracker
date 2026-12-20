"use client";
import { useSyncExternalStore } from "react";

// Shared J.A.R.V.I.S state so the Home emblem, sidebar and console stay in step.
export type JarvisStatus = "idle" | "listening" | "thinking" | "speaking" | "confirm";
type State = { open: boolean; status: JarvisStatus; wake: number };
let state: State = { open: false, status: "idle", wake: 0 };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((s) => s()); };

export const jarvis = {
  get: () => state,
  /** Open the console and start listening. */
  summon: () => {
    // Speaking needs a click or key press first in some browsers: unlock it now,
    // so the spoken reply can play later without you touching anything.
    try {
      if (typeof window !== "undefined" && "speechSynthesis" in window && !state.open) {
        const u = new SpeechSynthesisUtterance(" "); u.volume = 0; window.speechSynthesis.speak(u);
      }
    } catch { /* ignore */ }
    set({ open: true, wake: Date.now() });
  },
  close: () => set({ open: false, status: "idle" }),
  setStatus: (status: JarvisStatus) => set({ status }),
};
const SERVER: State = { open: false, status: "idle", wake: 0 };
export function useJarvis() {
  return useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, () => state, () => SERVER);
}
