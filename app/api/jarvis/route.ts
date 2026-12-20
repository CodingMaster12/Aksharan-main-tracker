// J.A.R.V.I.S brain: forwards the conversation to Claude with the planner tools.
// The Claude key stays on the server (Vercel env var ANTHROPIC_API_KEY); only the
// signed-in owner can use this endpoint.
import Anthropic from "@anthropic-ai/sdk";
import { JARVIS_SYSTEM, JARVIS_TOOLS } from "@/lib/jarvisTools";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MODEL = process.env.JARVIS_MODEL || "claude-haiku-5-5";
const MAX_BODY = 400_000;

async function signedIn(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!token || !url || !key) return false;
  const res = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` }, cache: "no-store" });
  return res.ok;
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: "missing_key" }, { status: 503 });
  if (!(await signedIn(req))) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const raw = await req.text();
  if (raw.length > MAX_BODY) return Response.json({ error: "Conversation too long. Close J.A.R.V.I.S and start again." }, { status: 413 });
  let messages: Anthropic.MessageParam[];
  try {
    messages = JSON.parse(raw).messages;
    if (!Array.isArray(messages) || !messages.length || messages[0].role !== "user") throw new Error();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }

  const client = new Anthropic();
  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 4000,
      system: [{ type: "text", text: JARVIS_SYSTEM, cache_control: { type: "ephemeral" } }],
      tools: JARVIS_TOOLS,
      output_config: { effort: "low" },
      messages,
    });
    return Response.json({ content: res.content, stop_reason: res.stop_reason });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return Response.json({ error: "The Claude API key in Vercel is invalid." }, { status: 502 });
    if (e instanceof Anthropic.RateLimitError) return Response.json({ error: "Too many requests. Try again in a moment." }, { status: 429 });
    if (e instanceof Anthropic.BadRequestError) { console.error("jarvis bad request", e.message); return Response.json({ error: "I couldn't process that. Try again." }, { status: 400 }); }
    if (e instanceof Anthropic.APIError) { console.error("jarvis api", e.status, e.message); return Response.json({ error: "Claude is unavailable right now." }, { status: 502 }); }
    console.error("jarvis", e);
    return Response.json({ error: "Something went wrong." }, { status: 500 });
  }
}
