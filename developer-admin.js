import { supabase } from "./supabase-client.js";

export async function adminCall(password, action, targetUid = "", page = 1) {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) throw new Error("Sign in to SKYFORGE before opening Developer Panel.");
  const { data, error } = await supabase.functions.invoke("developer-admin", {
    body: { password, action, targetUid, page: Number(page) || 1 }
  });
  if (error) throw new Error(error.message || "Developer administration failed.");
  if (data?.error) throw new Error(data.error);
  return data;
}
