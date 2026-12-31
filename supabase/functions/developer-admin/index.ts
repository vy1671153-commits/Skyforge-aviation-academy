import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const expected = Deno.env.get("SKYFORGE_DEV_PASSWORD")!;
    if (!url || !anon || !service || !expected) throw new Error("Developer function secrets are not configured.");
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return Response.json({ error: "Sign in required." }, { status: 401, headers: cors });
    const userClient = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return Response.json({ error: "Valid sign-in required." }, { status: 401, headers: cors });
    const { password, action, targetUid, page } = await req.json();
    if (typeof password !== "string" || password.length > 256 || password !== expected) {
      return Response.json({ error: "Developer access denied." }, { status: 403, headers: cors });
    }
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    if (action === "listAccounts") {
      const pageNumber = Math.max(1, Math.min(10000, Number(page) || 1));
      const { data, error } = await admin.auth.admin.listUsers({ page: pageNumber, perPage: 50 });
      if (error) throw error;
      return Response.json({
        callerUid: authData.user.id,
        nextPage: data.users.length === 50 ? pageNumber + 1 : null,
        users: data.users.map((u) => ({
          uid: u.id,
          displayName: u.user_metadata?.display_name || u.email || "Guest pilot",
          email: u.email || "",
          createdAt: u.created_at || "",
          lastSignInTime: u.last_sign_in_at || "",
          disabled: !!u.banned_until,
          providers: u.app_metadata?.providers || (u.is_anonymous ? ["anonymous"] : [])
        }))
      }, { headers: cors });
    }
    if (action === "deleteAccount") {
      if (typeof targetUid !== "string" || !targetUid || targetUid === authData.user.id) {
        return Response.json({ error: "Choose a different account to delete." }, { status: 400, headers: cors });
      }
      const { error } = await admin.auth.admin.deleteUser(targetUid);
      if (error) throw error;
      return Response.json({ deleted: true, uid: targetUid }, { headers: cors });
    }
    return Response.json({ error: "Unknown developer action." }, { status: 400, headers: cors });
  } catch (error) {
    return Response.json({ error: error?.message || "Developer administration failed." }, { status: 500, headers: cors });
  }
});
