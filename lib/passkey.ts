"use client";
import { browserSupportsWebAuthn, startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { SUPABASE_URL, supabase } from "./supabase";

const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

async function call(action: string, extra: Record<string, unknown> = {}, token?: string) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/passkey`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ action, ...extra }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

/** The one address Touch ID was set up on. Passkeys only work on the exact site they were made on. */
export const TOUCH_ID_HOST = "jarvis-delta-six-45.vercel.app";
export const touchIdWrongSite = () =>
  typeof window !== "undefined" && !["localhost", TOUCH_ID_HOST].includes(window.location.hostname);

/** Turns a browser error into something readable. */
export function touchIdMessage(e: unknown) {
  const err = e as Error;
  if (err?.name === "NotAllowedError") return "Touch ID was cancelled or timed out. Tap the fingerprint to try again.";
  if (err?.name === "InvalidStateError") return "This Mac already has Touch ID set up here.";
  if (err?.name === "SecurityError" || touchIdWrongSite()) return `Touch ID only works at ${TOUCH_ID_HOST}.`;
  if (err instanceof TypeError) return "Couldn't reach the server. Check your connection and try again.";
  return err?.message || "Touch ID failed.";
}

export const touchIdSupported = () => typeof window !== "undefined" && browserSupportsWebAuthn();

// Safari only shows the Touch ID prompt if it opens straight from your click.
// So the server's challenge is fetched ahead of time, and the click opens Touch ID instantly.
type Prepared = { id: string; options: never; at: number };
const FRESH_MS = 4 * 60_000; // challenges expire after 5 minutes
let loginPrep: Promise<Prepared> | null = null;
let setupPrep: Promise<Prepared> | null = null;
const fresh = async (p: Promise<Prepared> | null) => {
  if (!p) return null;
  try { const v = await p; return Date.now() - v.at < FRESH_MS ? v : null; } catch { return null; }
};

/** Fetch a sign-in challenge in the background (call on page load). */
export function prepareTouchIdLogin() {
  if (touchIdWrongSite()) return;
  loginPrep = call("login-options").then((d) => ({ ...d, at: Date.now() }));
  loginPrep.catch(() => {});
}
/** Fetch a setup challenge in the background (call when the setup button appears). */
export async function prepareTouchIdSetup() {
  if (touchIdWrongSite()) return;
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return;
  setupPrep = call("register-options", {}, token).then((d) => ({ ...d, at: Date.now() }));
  setupPrep.catch(() => {});
}

/** One-time setup while signed in: saves this Mac's passkey. */
export async function registerTouchId() {
  if (touchIdWrongSite()) throw new Error(`Touch ID only works at ${TOUCH_ID_HOST}.`);
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sign in with your password first.");
  const ready = await fresh(setupPrep);
  setupPrep = null;
  const { id, options } = ready ?? (await call("register-options", {}, token));
  const response = await startRegistration({ optionsJSON: options });
  await call("register-verify", { id, response }, token);
}

/** Signs in with Touch ID. Waits as long as you need to reach the sensor. */
export async function signInWithTouchId() {
  if (touchIdWrongSite()) throw new Error(`Touch ID only works at ${TOUCH_ID_HOST}.`);
  const ready = await fresh(loginPrep);
  loginPrep = null;
  try {
    const { id, options } = ready ?? (await call("login-options"));
    const response = await startAuthentication({ optionsJSON: options });
    const { token_hash } = await call("login-verify", { id, response });
    const { error } = await supabase.auth.verifyOtp({ token_hash, type: "email" });
    if (error) throw new Error(error.message);
  } finally {
    prepareTouchIdLogin(); // ready for the next try straight away
  }
}
