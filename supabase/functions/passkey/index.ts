// Touch ID (passkey) registration and sign-in for the single-owner planner.
// POST { action: "register-options" }                 (signed in)
// POST { action: "register-verify", id, response }    (signed in)
// POST { action: "login-options" }
// POST { action: "login-verify", id, response }       -> { token_hash } for supabase.auth.verifyOtp
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import {
  generateAuthenticationOptions, generateRegistrationOptions,
  verifyAuthenticationResponse, verifyRegistrationResponse,
} from "npm:@simplewebauthn/server@14.2.1";
import { isoBase64URL } from "npm:@simplewebauthn/server@14.2.1/helpers";

const OWNER_EMAIL = "owner@jarvis.local";
// Sites allowed to use Touch ID. A passkey only works on the exact site it was made on.
const ORIGINS = ["https://jarvis-delta-six-45.vercel.app", "http://localhost:3000"];

const cors = (origin: string) => ({
  // Echo the caller's origin so a wrong-address visit gets a readable error, not a silent CORS block.
  "Access-Control-Allow-Origin": origin || ORIGINS[0],
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function takeChallenge(id: string, kind: string) {
  const { data } = await admin.from("passkey_challenges").delete().eq("id", id).eq("kind", kind)
    .gt("expires_at", new Date().toISOString()).select("challenge, user_id").maybeSingle();
  if (!data) throw new Error("This request expired. Try again.");
  return data;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!ORIGINS.includes(origin)) return json({ error: `Touch ID only works at ${new URL(ORIGINS[0]).hostname}.` }, 403);
  const rpID = new URL(origin).hostname;

  try {
    const body = await req.json();
    const action = body?.action as string;

    // ----- Registration: must already be signed in with the password -----
    if (action === "register-options" || action === "register-verify") {
      const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
      const { data: u, error } = await admin.auth.getUser(jwt);
      if (error || !u.user) return json({ error: "Sign in with your password first." }, 401);
      const user = u.user;

      if (action === "register-options") {
        const { data: existing } = await admin.from("passkeys").select("id, transports").eq("user_id", user.id);
        const options = await generateRegistrationOptions({
          rpName: "J.A.R.V.I.S", rpID, userName: "J.A.R.V.I.S owner", userDisplayName: "J.A.R.V.I.S",
          userID: new TextEncoder().encode(user.id), attestationType: "none",
          excludeCredentials: (existing ?? []).map((c) => ({ id: c.id, transports: c.transports })),
          authenticatorSelection: { residentKey: "preferred", userVerification: "required", authenticatorAttachment: "platform" },
          timeout: 120_000, // plenty of time to reach the sensor
        });
        const { data: ch, error: e2 } = await admin.from("passkey_challenges")
          .insert({ challenge: options.challenge, kind: "register", user_id: user.id }).select("id").single();
        if (e2) throw e2;
        return json({ id: ch.id, options });
      }

      const ch = await takeChallenge(body.id, "register");
      if (ch.user_id !== user.id) return json({ error: "Challenge mismatch." }, 400);
      const v = await verifyRegistrationResponse({
        response: body.response, expectedChallenge: ch.challenge, expectedOrigin: origin, expectedRPID: rpID,
        requireUserVerification: true,
      });
      if (!v.verified) return json({ error: "Touch ID couldn't be verified." }, 400);
      const c = v.registrationInfo.credential;
      const { error: e3 } = await admin.from("passkeys").upsert({
        id: c.id, user_id: user.id, public_key: isoBase64URL.fromBuffer(c.publicKey),
        counter: c.counter, transports: c.transports ?? [],
      });
      if (e3) throw e3;
      return json({ ok: true });
    }

    // ----- Sign-in -----
    if (action === "login-options") {
      const { data: keys } = await admin.from("passkeys").select("id, transports");
      if (!keys?.length) return json({ error: "Touch ID isn't set up yet. Sign in with your password, then use \"Set up Touch ID\"." }, 404);
      const options = await generateAuthenticationOptions({
        rpID, userVerification: "required", timeout: 120_000,
        allowCredentials: keys.map((k) => ({ id: k.id, transports: k.transports })),
      });
      const { data: ch, error } = await admin.from("passkey_challenges")
        .insert({ challenge: options.challenge, kind: "login" }).select("id").single();
      if (error) throw error;
      return json({ id: ch.id, options });
    }

    if (action === "login-verify") {
      const ch = await takeChallenge(body.id, "login");
      const { data: key } = await admin.from("passkeys").select("*").eq("id", body.response?.id).maybeSingle();
      if (!key) return json({ error: "This passkey isn't registered here." }, 400);
      const v = await verifyAuthenticationResponse({
        response: body.response, expectedChallenge: ch.challenge, expectedOrigin: origin, expectedRPID: rpID,
        requireUserVerification: true,
        credential: { id: key.id, publicKey: isoBase64URL.toBuffer(key.public_key), counter: Number(key.counter), transports: key.transports },
      });
      if (!v.verified) return json({ error: "Touch ID didn't match." }, 401);
      await admin.from("passkeys").update({ counter: v.authenticationInfo.newCounter, last_used_at: new Date().toISOString() }).eq("id", key.id);
      // Mint a one-time sign-in token for the owner (nothing is emailed).
      const { data: link, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: OWNER_EMAIL });
      if (error) throw error;
      return json({ token_hash: link.properties.hashed_token });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
