import { requireAdmin } from "@/lib/admin";
import { getDataset } from "@/lib/data";
import { dateSq, eur } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;
  const { sb } = await requireAdmin();
  let stats: [string, number][];
  let recent: { product: string; branch: string; price: number; at: string; source: string }[] = [];

  if (sb) {
    const count = async (t: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
      const q = sb.from(t).select("id", { count: "exact", head: true });
      return (await (f ? f(q) : q)).count ?? 0;
    };
    const [users, chains, branches, products, promos, prices] = await Promise.all([
      count("user_profiles"), count("supermarkets"), count("supermarket_branches"), count("products"),
      count("promotions", (q) => q.eq("active", true).gte("ends_at", new Date().toISOString())), count("product_prices"),
    ]);
    stats = [["Përdorues", users], ["Supermarkete", chains], ["Degë", branches], ["Produkte", products], ["Promocione aktive", promos], ["Regjistrime çmimesh", prices]];
    const { data } = await sb.from("product_prices").select("price,updated_at,source,products(name),supermarket_branches(name)").order("updated_at", { ascending: false }).limit(10);
    recent = ((data ?? []) as any[]).map((r) => ({ product: r.products?.name, branch: r.supermarket_branches?.name, price: Number(r.price), at: r.updated_at, source: r.source })); // eslint-disable-line @typescript-eslint/no-explicit-any
  } else {
    const ds = await getDataset(); const byId = new Map(ds.products.map((p) => [p.id, p.name])); const bId = new Map(ds.branches.map((b) => [b.id, b.name]));
    stats = [["Përdorues", 0], ["Supermarkete", ds.chains.length], ["Degë", ds.branches.length], ["Produkte", ds.products.length], ["Promocione aktive", ds.promotions.length], ["Regjistrime çmimesh", ds.prices.length]];
    recent = [...ds.prices].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 10).map((r) => ({ product: byId.get(r.productId) ?? "", branch: bId.get(r.branchId) ?? "", price: r.price, at: r.updatedAt, source: r.source }));
  }
  return (
    <div className="space-y-8">
      {err && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{err}</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {stats.map(([k, v]) => <div key={k} className="card p-4"><p className="text-xs font-semibold uppercase text-slate-500">{k}</p><p className="mt-1 text-3xl font-extrabold">{v.toLocaleString("sq-AL")}</p></div>)}
      </div>
      <section>
        <h2 className="section-title mb-3">Çmimet e përditësuara së fundi</h2>
        <div className="card overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-2.5">Produkti</th><th className="px-4 py-2.5">Dega</th><th className="px-4 py-2.5">Çmimi</th><th className="px-4 py-2.5">Burimi</th><th className="px-4 py-2.5">Data</th></tr></thead>
          <tbody>{recent.map((r, i) => <tr key={i} className="border-t border-slate-50"><td className="px-4 py-2">{r.product}</td><td className="px-4 py-2">{r.branch}</td><td className="px-4 py-2 font-semibold">{eur(r.price)}</td><td className="px-4 py-2">{r.source}</td><td className="px-4 py-2">{dateSq(r.at)}</td></tr>)}
            {recent.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-500">Asnjë çmim ende.</td></tr>}</tbody></table></div>
      </section>
    </div>
  );
}
