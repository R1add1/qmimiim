import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDataset, getSelectedCity } from "@/lib/data";
import { activePromotions, searchProducts } from "@/lib/compare";
import { cityBySlug } from "@/lib/cities";
import { CATEGORIES } from "@/lib/demo-data";
import { dateSq, daysLeft, eur } from "@/lib/format";
import { AddToListButton } from "@/components/ProductActions";
import { Empty, FreshnessBadge } from "@/components/Misc";

export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [ds, { slug }] = await Promise.all([getDataset(), params]);
  const c = ds.chains.find((x) => x.slug === slug);
  return { title: c ? `${c.name} – çmime dhe oferta` : "Marketi" };
}

export default async function ChainPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const [{ slug }, sp, ds, selected] = await Promise.all([params, searchParams, getDataset(), getSelectedCity()]);
  const chain = ds.chains.find((c) => c.slug === slug);
  if (!chain) notFound();

  const allBranches = ds.branches.filter((b) => b.chainId === chain.id && b.active);
  const cityParam = one(sp.qyteti);
  const city = cityParam === "all" ? null : (cityBySlug(cityParam)?.slug ?? selected);
  const branches = allBranches.filter((b) => !city || b.citySlug === city);
  const branchId = branches.find((b) => b.id === one(sp.dega))?.id;
  const availableCities = [...new Set(allBranches.map((b) => b.citySlug))].map((s) => cityBySlug(s)).filter(Boolean);
  const scope = { city, chain: chain.slug, branchId };

  const q = one(sp.q), category = one(sp.category) || undefined;
  const products = searchProducts(ds, { ...scope, q, category, sort: "name" });
  const promos = activePromotions(ds, { city, chain: chain.slug }).filter((o) => !branchId || o.branch.id === branchId).sort((a, b) => b.discountPct - a.discountPct);
  const lastUpdate = ds.prices.filter((r) => allBranches.some((b) => b.id === r.branchId)).map((r) => r.updatedAt).sort().pop();
  const keep = (extra: Record<string, string>) => `/marketet/${chain.slug}?${new URLSearchParams({ ...(cityParam ? { qyteti: cityParam } : {}), ...extra })}`;

  return (
    <div className="space-y-10">
      <header className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl text-4xl font-extrabold text-white" style={{ background: chain.color }}>{chain.name[0]}</div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{chain.name}</h1>
          <p className="mt-1 max-w-2xl text-slate-600">{chain.description}</p>
          <p className="mt-2 text-xs text-slate-500">{allBranches.length} degë në {availableCities.length} qytete · Çmimet e fundit të përditësuara: {lastUpdate ? dateSq(lastUpdate) : "–"}{ds.isDemo && " · DEMO"}</p>
        </div>
      </header>

      <section>
        <h2 className="section-title mb-3">Qytetet ku gjendet</h2>
        <div className="flex flex-wrap gap-2">
          <Link href={`/marketet/${chain.slug}?qyteti=all`} className={`chip !px-3 !py-1.5 ${!city ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-brand-50"}`}>Të gjitha</Link>
          {availableCities.map((c) => <Link key={c!.slug} href={`/marketet/${chain.slug}?qyteti=${c!.slug}`} className={`chip !px-3 !py-1.5 ${c!.slug === city ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-brand-50"}`}>{c!.name}</Link>)}
        </div>
        {allBranches.every((b) => b.citySlug !== selected) && city === selected && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{chain.name} nuk ka degë në {cityBySlug(selected)?.name}. Zgjidh një qytet tjetër më lart.</p>}
      </section>

      <section>
        <h2 className="section-title mb-3">Degët {city ? `në ${cityBySlug(city)?.name}` : ""}</h2>
        {branches.length === 0 ? <p className="text-sm text-slate-500">Asnjë degë për këtë zgjedhje.</p> : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {branches.map((b) => (
              <Link key={b.id} href={keep({ dega: b.id === branchId ? "" : b.id })} className={`card p-4 transition hover:shadow-lift ${b.id === branchId ? "border-brand-600 ring-4 ring-brand-100" : ""}`}>
                <p className="font-semibold">{b.name}</p>
                <p className="text-sm text-slate-600">{b.address}</p>
                <p className="mt-1 text-xs text-slate-500">🕗 {b.hours ?? "Orari nuk është dhënë"}{b.phone ? ` · ☎ ${b.phone}` : ""}</p>
                <p className="mt-2 text-xs font-semibold text-brand-700">{b.id === branchId ? "✓ Po shfaqen çmimet e kësaj dege (kliko për ta hequr)" : "Shiko çmimet e kësaj dege →"}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="section-title mb-3">Promocionet aktuale</h2>
        {promos.length === 0 ? <p className="text-sm text-slate-500">Nuk ka promocione aktive.</p> : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {promos.slice(0, 8).map((o) => (
              <Link key={o.branch.id + o.productId} href={`/produktet/${o.productId}`} className="card p-4 transition hover:shadow-lift">
                <span className="chip bg-rose-600 text-white">-{o.discountPct}%</span>
                <p className="mt-2 line-clamp-2 text-sm font-semibold">{o.product.name}</p>
                <p><b className="text-lg">{eur(o.price)}</b> <s className="text-sm text-slate-400">{eur(o.originalPrice!)}</s></p>
                <p className="text-xs text-slate-500">{o.branch.name} · edhe {daysLeft(o.promoEndsAt!)} ditë</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="section-title mb-3">Katalogu i produkteve {branchId && `· ${branches.find((b) => b.id === branchId)?.name}`}</h2>
        <form method="get" className="mb-4 flex flex-wrap gap-2">
          {cityParam && <input type="hidden" name="qyteti" value={cityParam} />}
          {branchId && <input type="hidden" name="dega" value={branchId} />}
          <input name="q" defaultValue={q} placeholder="Kërko në katalogun e marketit…" className="input !w-full sm:!w-72" aria-label="Kërko" />
          <select name="category" defaultValue={category ?? ""} className="input !w-auto" aria-label="Kategoria"><option value="">Të gjitha kategoritë</option>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
          <button className="btn-primary">Filtro</button>
        </form>
        {products.length === 0 ? <Empty title="Asnjë produkt" hint="Ky market nuk ka çmime të regjistruara për këtë zgjedhje." /> : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Produkti</th><th className="px-4 py-3">Çmimi</th><th className="px-4 py-3">Përditësimi</th><th className="px-4 py-3" /></tr></thead>
              <tbody>
                {products.slice(0, 100).map((v) => (
                  <tr key={v.product.id} className="border-b border-slate-50 last:border-0">
                    <td className="px-4 py-2.5"><Link href={`/produktet/${v.product.id}`} className="font-medium hover:text-brand-700">{v.category?.icon} {v.product.name}</Link><div className="text-xs text-slate-500">{v.product.brand} · {v.product.size}</div></td>
                    <td className="px-4 py-2.5 font-bold">{eur(v.best!.price)}{v.best!.discountPct > 0 && <span className="chip ml-2 bg-rose-100 text-rose-700">-{v.best!.discountPct}%</span>}{!branchId && v.offers.length > 1 && <span className="ml-1 text-xs font-normal text-slate-400">(nga)</span>}</td>
                    <td className="px-4 py-2.5"><FreshnessBadge offer={v.best!} /></td>
                    <td className="px-4 py-2.5 text-right"><AddToListButton productId={v.product.id} compact /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
