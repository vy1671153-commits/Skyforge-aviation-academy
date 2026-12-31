import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json" }
});
function constantTimeEqual(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const expected = Deno.env.get("SKYFORGE_DEV_PASSWORD");
    if (!url || !anon || !service || !expected) return json({ error: "Developer function secrets are not configured." }, 503);
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sign in required." }, 401);
    const userClient = createClient(url, anon, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "A valid signed-in account is required." }, 401);
    const body = await req.json();
    const password = typeof body.password === "string" ? body.password : "";
    if (!constantTimeEqual(password, expected)) return json({ error: "Developer access denied." }, 403);
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    if (body.action === "listAccounts") {
      const page = Math.max(1, Math.min(10000, Number(body.page) || 1));
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 50 });
      if (error) throw error;
      return json({
        callerUid: authData.user.id,
        nextPage: data.users.length === 50 ? page + 1 : null,
        users: data.users.map(u => ({
          uid: u.id,
          displayName: u.user_metadata?.display_name || u.email || "Pilot",
          email: u.email || "",
          createdAt: u.created_at || "",
          lastSignInTime: u.last_sign_in_at || "",
          disabled: !!u.banned_until,
          providers: u.app_metadata?.providers || (u.is_anonymous ? ["anonymous"] : [])
        }))
      });
    }
    if (body.action === "deleteAccount") {
      const uid = typeof body.targetUid === "string" ? body.targetUid : "";
      if (!uid || uid === authData.user.id) return json({ error: "Choose another account; deleting the current session is not allowed." }, 400);
      const { error } = await admin.auth.admin.deleteUser(uid);
      if (error) throw error;
      return json({ deleted: true, uid });
    }
    return json({ error: "Unknown developer action." }, 400);
  } catch (error) {
    return json({ error: error?.message || "Developer administration failed." }, 500);
  }
});
