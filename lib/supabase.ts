"use client";
import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/** The site has a single owner account; you only ever type the password. */
export const OWNER_EMAIL = "owner@jarvis.local";

export const supabase = createClient(SUPABASE_URL, KEY);

/** Calls the `owner` edge function (first-run setup). */
export async function ownerFn(method: "GET" | "POST", body?: unknown) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/owner`, {
    method,
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
