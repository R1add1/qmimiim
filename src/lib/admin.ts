import "server-only";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "./supabase/env";
import { createClient } from "./supabase/server";

/** Kthen klientin e sesionit të adminit ose ridrejton. RLS e zbaton sërish rolin në DB. */
export async function requireAdmin() {
  if (!supabaseConfigured) return { sb: null, user: null, role: null as string | null };
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const { data: role } = await sb.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (!role) redirect("/");
  return { sb, user, role: role.role as string };
}
