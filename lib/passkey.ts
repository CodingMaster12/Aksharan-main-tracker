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

/** Turns a browser error into something readable. */
export function touchIdMessage(e: unknown) {
  const err = e as Error;
  if (err?.name === "NotAllowedError") return "Touch ID was cancelled.";
  if (err?.name === "InvalidStateError") return "This Mac already has Touch ID set up here.";
  return err?.message || "Touch ID failed.";
}

export const touchIdSupported = () => typeof window !== "undefined" && browserSupportsWebAuthn();

/** One-time setup while signed in: saves this Mac's passkey. */
export async function registerTouchId() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sign in with your password first.");
  const { id, options } = await call("register-options", {}, token);
  const response = await startRegistration({ optionsJSON: options });
  await call("register-verify", { id, response }, token);
}

/** Signs in with Touch ID. */
export async function signInWithTouchId() {
  const { id, options } = await call("login-options");
  const response = await startAuthentication({ optionsJSON: options });
  const { token_hash } = await call("login-verify", { id, response });
  const { error } = await supabase.auth.verifyOtp({ token_hash, type: "email" });
  if (error) throw new Error(error.message);
}
