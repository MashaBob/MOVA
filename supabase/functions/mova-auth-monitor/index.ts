import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.89.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const ALLOWED_ORIGINS = new Set(["https://heymova.com", "https://www.heymova.com"]);

function cors(origin: string | null) {
  const allowed = origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://heymova.com";
  return { "Access-Control-Allow-Origin": allowed, "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}
function reply(body: Record<string, unknown>, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response("Forbidden", { status: 403 });
    return new Response("ok", { headers: cors(origin) });
  }
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405, origin);
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return reply({ error: "Origin not allowed" }, 403, origin);
  try {
    const body = await req.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const successful = body?.successful === true;
    if (!email || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ error: "Invalid email" }, 400, origin);
    if (successful) {
      const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
      if (!token) return reply({ error: "A verified session is required" }, 401, origin);
      const { data, error } = await admin.auth.getUser(token);
      if (error || !data.user?.email || data.user.email.toLowerCase() !== email) return reply({ error: "Session/email mismatch" }, 401, origin);
    }
    const errorCode = successful ? null : String(body?.error_code ?? "AUTH_FAILED").replace(/[^a-zA-Z0-9_.:-]/g, "_").slice(0, 80);
    const failureReason = successful ? null : String(body?.failure_reason ?? "Authentication failed").replace(/[\r\n\t]/g, " ").slice(0, 500);
    const userAgent = (req.headers.get("user-agent") ?? "").slice(0, 1000) || null;
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { count, error: countError } = await admin.from("mova_auth_attempts").select("id", { count: "exact", head: true }).eq("email", email).gte("attempted_at", since);
    if (countError) throw countError;
    const { data: inserted, error: insertError } = await admin.from("mova_auth_attempts").insert({
      email, successful, error_code: errorCode, failure_reason: failureReason, user_agent: userAgent, retry_count: (count ?? 0) + 1
    }).select("id,attempted_at,retry_count").single();
    if (insertError) throw insertError;
    return reply({ ok: true, event: inserted }, 200, origin);
  } catch (error) {
    console.error("mova-auth-monitor error", error);
    return reply({ error: "Unable to record authentication event" }, 500, origin);
  }
});
