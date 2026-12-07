import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.89.0";

const url = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
const origins = new Set(["https://heymova.com", "https://www.heymova.com"]);

function headers(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && origins.has(origin) ? origin : "https://heymova.com",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
}
function reply(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}
async function count(table: string) {
  const { count, error } = await admin.from(table).select("*", { count: "exact", head: true });
  return { ok: !error, count: count ?? 0, error: error ? "Database query failed" : null };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && !origins.has(origin)) return new Response("Forbidden", { status: 403 });
    return new Response("ok", { headers: headers(origin) });
  }
  if (req.method !== "GET") return reply({ error: "Method not allowed" }, 405, origin);
  if (!origin || !origins.has(origin)) return reply({ error: "Origin not allowed" }, 403, origin);

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return reply({ error: "Authentication required" }, 401, origin);
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth.user) return reply({ error: "Invalid session" }, 401, origin);

  const { data: staff, error: staffError } = await admin
    .from("mova_staff").select("role").eq("user_id", auth.user.id).maybeSingle();
  if (staffError) return reply({ error: "Unable to verify owner role" }, 503, origin);
  if (staff?.role !== "owner") return reply({ error: "Owner access required" }, 403, origin);

  const [courses, authAttempts, guardianAlerts, nikaWallets, profiles] = await Promise.all([
    count("courses"),
    count("mova_auth_attempts"),
    count("mova_guardian_alerts"),
    count("mova_nika_wallets"),
    count("profiles"),
  ]);
  const checks = [
    { id: "database", label: "Base de datos", ...courses },
    { id: "auth", label: "Registro de accesos", ...authAttempts },
    { id: "guardian", label: "MOVA Guardian", ...guardianAlerts },
    { id: "nika", label: "Cuentas NIKA", ...nikaWallets },
    { id: "accounts", label: "Perfiles de alumnos", ...profiles },
  ];
  const failed = checks.filter((item) => !item.ok);
  return reply({
    ok: failed.length === 0,
    generated_at: new Date().toISOString(),
    overall: failed.length ? "degraded" : "operational",
    checks,
    summary: { checks: checks.length, healthy: checks.length - failed.length, failed: failed.length },
  }, 200, origin);
});
