import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { ProfileClient } from "@/components/ProfileClient";
import { cityBySlug } from "@/lib/cities";

export const metadata: Metadata = { title: "Profili im" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  if (!supabaseConfigured) {
    return <div className="card mx-auto max-w-lg p-8 text-center"><h1 className="text-xl font-bold">Profili</h1><p className="mt-2 text-sm text-slate-600">Llogaritë kërkojnë Supabase të konfiguruar. Shih README.</p></div>;
  }
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login?next=/profili");

  const [profile, favs, favMarkets, alerts, notes, admin] = await Promise.all([
    sb.from("user_profiles").select("full_name,notify_email,notify_push,cities(slug)").eq("id", user.id).maybeSingle(),
    sb.from("favorites").select("id,products(id,name,brand)").eq("user_id", user.id).not("product_id", "is", null),
    sb.from("favorites").select("id,supermarkets(slug,name)").eq("user_id", user.id).not("supermarket_id", "is", null),
    sb.from("price_alerts").select("id,products(id,name),cities(name)").eq("user_id", user.id),
    sb.from("notifications").select("id,title,body,read,created_at,product_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30),
    sb.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle(),
  ]);
  const p = profile.data as unknown as { full_name: string | null; notify_email: boolean; notify_push: boolean; cities: { slug: string } | null } | null;
  /* eslint-disable @typescript-eslint/no-explicit-any */
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Profili im</h1><p className="text-sm text-slate-500">{user.email}{p?.cities?.slug ? ` · ${cityBySlug(p.cities.slug)?.name}` : ""}</p></div>
        {admin.data && <Link href="/admin" className="btn-primary">Paneli i adminit</Link>}
      </div>
      <ProfileClient
        userId={user.id}
        profile={{ fullName: p?.full_name ?? "", notifyEmail: p?.notify_email ?? true, notifyPush: p?.notify_push ?? false }}
        favorites={(favs.data as any[] ?? []).map((f) => ({ id: f.id, productId: f.products?.id, name: f.products?.name, brand: f.products?.brand }))}
        markets={(favMarkets.data as any[] ?? []).map((f) => ({ id: f.id, slug: f.supermarkets?.slug, name: f.supermarkets?.name }))}
        alerts={(alerts.data as any[] ?? []).map((a) => ({ id: a.id, productId: a.products?.id, name: a.products?.name, city: a.cities?.name }))}
        notifications={(notes.data as any[] ?? []).map((n) => ({ id: n.id, title: n.title, body: n.body, read: n.read, createdAt: n.created_at, productId: n.product_id }))}
      />
    </div>
  );
}
