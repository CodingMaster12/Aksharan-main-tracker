// First-run setup for the single-owner planner.
// GET  -> { claimed: boolean }
// POST { password } -> creates the one owner account (only if none exists yet).
import { createClient } from "npm:@supabase/supabase-js@2.120.1";

export const OWNER_EMAIL = "owner@jarvis.local";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function claimed() {
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
  if (error) throw error;
  return data.users.length > 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (req.method === "GET") return json({ claimed: await claimed() });
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
    if (await claimed()) return json({ error: "This planner already has an owner." }, 409);
    const { password } = await req.json().catch(() => ({}));
    if (typeof password !== "string" || password.length < 8)
      return json({ error: "Password must be at least 8 characters." }, 400);
    const { error } = await admin.auth.admin.createUser({ email: OWNER_EMAIL, password, email_confirm: true });
    if (error) return json({ error: error.message }, 400);
    return json({ ok: true });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
