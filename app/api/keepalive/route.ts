// Called once a day by Vercel Cron so the free Supabase project never pauses for inactivity.
export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return Response.json({ ok: false, error: "Supabase env vars missing" }, { status: 500 });
  const res = await fetch(`${url}/functions/v1/owner`, { headers: { apikey: key }, cache: "no-store" });
  return Response.json({ ok: res.ok, status: res.status, at: new Date().toISOString() });
}
