import { requireAdmin } from "@/lib/admin";
import { dateSq } from "@/lib/format";
import { setUserActive } from "../actions";

export const dynamic = "force-dynamic";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { sb, user } = await requireAdmin();
  if (!sb) return <p className="text-sm text-slate-600">Konfiguro Supabase për të menaxhuar përdoruesit.</p>;
  const [{ data: users }, lists, favs, alerts, roles] = await Promise.all([
    sb.from("user_profiles").select("id,full_name,is_active,created_at,cities(name)").order("created_at", { ascending: false }).limit(200),
    sb.from("shopping_lists").select("user_id").limit(5000), sb.from("favorites").select("user_id").limit(5000),
    sb.from("price_alerts").select("user_id").limit(5000), sb.from("admin_roles").select("user_id,role"),
  ]);
  const tally = (rows: { user_id: string }[] | null) => (rows ?? []).reduce<Record<string, number>>((a, r) => ({ ...a, [r.user_id]: (a[r.user_id] ?? 0) + 1 }), {});
  const L = tally(lists.data), F = tally(favs.data), A = tally(alerts.data);
  const roleOf = new Map((roles.data ?? []).map((r) => [r.user_id, r.role]));
  return (
    <div>
      {sp.ok && <p role="status" className="mb-3 rounded-xl bg-brand-50 p-3 text-sm text-brand-800">✓ U ruajt.</p>}
      {sp.err && <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{sp.err}</p>}
      <h2 className="section-title mb-3">Përdoruesit ({users?.length ?? 0})</h2>
      <div className="card overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-2.5">Emri</th><th className="px-4 py-2.5">Komuna</th><th className="px-4 py-2.5">Roli</th><th className="px-4 py-2.5">Aktiviteti</th><th className="px-4 py-2.5">Regjistruar</th><th className="px-4 py-2.5">Statusi</th></tr></thead>
        <tbody>{(users ?? []).map((u) => (
          <tr key={u.id} className="border-t border-slate-50">
            <td className="px-4 py-2 font-medium">{u.full_name ?? "—"}<div className="font-mono text-[10px] text-slate-400">{u.id.slice(0, 8)}</div></td>
            <td className="px-4 py-2">{(u.cities as unknown as { name: string } | null)?.name ?? "–"}</td>
            <td className="px-4 py-2">{roleOf.get(u.id) ?? "user"}</td>
            <td className="px-4 py-2 text-xs text-slate-600">{L[u.id] ?? 0} lista · {F[u.id] ?? 0} të preferuara · {A[u.id] ?? 0} alarme</td>
            <td className="px-4 py-2">{dateSq(u.created_at)}</td>
            <td className="px-4 py-2"><form action={setUserActive}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="active" value={u.is_active ? "0" : "1"} />
              <button disabled={u.id === user?.id} className={`chip !px-3 !py-1 ${u.is_active ? "bg-brand-100 text-brand-800 hover:bg-rose-100 hover:text-rose-700" : "bg-rose-100 text-rose-700 hover:bg-brand-100 hover:text-brand-800"} disabled:opacity-40`}>{u.is_active ? "Aktiv – çaktivizo" : "Çaktivizuar – aktivizo"}</button></form></td>
          </tr>))}</tbody></table></div>
      <p className="mt-3 text-xs text-slate-500">Rolet jepen me SQL (shih README): <code>insert into admin_roles …</code>.</p>
    </div>
  );
}
