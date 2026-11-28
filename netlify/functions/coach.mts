// =====================================================================
// AI coach: a Netlify Function (code that runs on Netlify's servers,
// never in your browser).
//
// Why it exists: your Claude API key must stay secret. If it were in the
// website code, anyone could open the browser dev tools, copy it and run up
// your bill. So the website calls THIS function, and only this function
// knows the key (from Netlify's environment variables).
//
// Security checks, in order:
//   1. Off unless ANTHROPIC_API_KEY is set.
//   2. Caller must send a valid Supabase login token (proves who they are).
//   3. That user's email must be in ALLOWED_EMAILS (only you).
//   4. Input size is capped so nobody can send a huge, expensive prompt.
//
// Not wired into the app's screens yet. That's the next phase.
// =====================================================================
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const SYSTEM = `You are a careful strength and conditioning coach.
The athlete is about 40, a former varsity rower, strong but prone to overtraining
and small aches when restarting. Trains 2-3 gym strength days and 1-2 conditioning
sessions per week. Goal: lean, athletic muscle, not bodybuilding.
Progress conservatively (at most ~5% load increases), include a deload every 4th week,
and vary exercises between blocks. Reply with a concise program the athlete can follow.`;

export default async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: "Use POST" });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return json(503, { error: "AI coach is not enabled yet" });

  // 2. Who is calling? Verify the Supabase access token with Supabase itself.
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { error: "Not signed in" });
  const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user?.email) return json(401, { error: "Invalid session" });

  // 3. Only allowed people may spend your API credits.
  const allowed = (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!allowed.includes(data.user.email.toLowerCase())) return json(403, { error: "Not allowed" });

  // 4. Validate input.
  let body: { request?: unknown; context?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Invalid JSON" });
  }
  const request = typeof body.request === "string" ? body.request.slice(0, 2000) : "";
  const context = JSON.stringify(body.context ?? {}).slice(0, 20000);
  if (!request) return json(400, { error: "Missing request" });

  const client = new Anthropic({ apiKey });
  try {
    const message = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 8000,
      output_config: { effort: "low" }, // keeps answers fast enough for a web request
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `Recent training data (JSON):\n${context}\n\nWhat I want:\n${request}`,
        },
      ],
    });
    if (message.stop_reason === "refusal") return json(422, { error: "The coach couldn't help with that request" });
    const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");
    return json(200, { text });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json(429, { error: "Too many requests, try again shortly" });
    if (e instanceof Anthropic.APIError) return json(502, { error: "AI service error" });
    return json(500, { error: "Unexpected error" });
  }
};
