import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDataset, getSelectedCity } from "@/lib/data";
import { priceHistory, viewProduct } from "@/lib/compare";
import { cityBySlug } from "@/lib/cities";
import { dateSq, daysLeft, eur } from "@/lib/format";
import { ProductImage } from "@/components/ProductCard";
import { AddToListButton, FavoriteButton, PriceAlertButton } from "@/components/ProductActions";
import { PriceChart } from "@/components/PriceChart";
import { FreshnessBadge } from "@/components/Misc";

export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const [ds, { id }] = await Promise.all([getDataset(), params]);
  const p = ds.products.find((x) => x.id === id);
  return { title: p ? `${p.name} – krahaso çmimet` : "Produkti" };
}

export default async function ProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const [{ id }, sp, ds, selected] = await Promise.all([params, searchParams, getDataset(), getSelectedCity()]);
  const p = ds.products.find((x) => x.id === id && x.active);
  if (!p) notFound();
  const nationwide = one(sp.nacional) === "1";
  const city = nationwide ? null : selected;
  const branchId = one(sp.dega) || undefined;
  const chainSlug = one(sp.chain) || undefined;
  const sortDesc = one(sp.rendit) === "shtrenjte";

  const allInCity = viewProduct(ds, p, { city });
  const view = viewProduct(ds, p, { city, branchId, chain: chainSlug });
  const offers = sortDesc ? [...view.offers].reverse() : view.offers;
  const history = priceHistory(ds, p.id, city);
  const cheapest = allInCity.best;
  const priciest = allInCity.offers[allInCity.offers.length - 1];
  const avg = allInCity.offers.length > 1 ? allInCity.offers.reduce((a, o) => a + o.price, 0) / allInCity.offers.length : null;
  const chainsHere = [...new Map(allInCity.offers.map((o) => [o.chain.slug, o.chain])).values()];
  const cityName = city ? cityBySlug(city)?.name : "Kosovë (kombëtare)";
  const qs = (extra: Record<string, string>) => {
    const u = new URLSearchParams({ ...(nationwide ? { nacional: "1" } : {}), ...extra });
    return `/produktet/${p.id}?${u}`;
  };

  return (
    <div className="space-y-8">
      <nav className="text-sm text-slate-500" aria-label="Rruga"><Link href="/produktet" className="hover:text-brand-700">Produktet</Link> / {view.category?.name} / <span className="text-slate-800">{p.name}</span></nav>

      <section className="grid gap-6 md:grid-cols-[320px_1fr]">
        <div className="card p-4"><ProductImage view={view} size="lg" /></div>
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-slate-500">{p.brand}</p>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{p.name}</h1>
          <p className="mt-1 text-slate-600">{p.size}{p.barcode ? <> · Barkodi: <span className="font-mono text-sm">{p.barcode}</span></> : null}</p>
          <p className="mt-3 max-w-prose text-sm text-slate-600">{p.description}</p>
          {cheapest ? (
            <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-2">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Çmimi më i ulët në {cityName}</p>
                <p className="flex items-baseline gap-2"><span className="text-4xl font-extrabold text-brand-700">{eur(cheapest.price)}</span>
                  {cheapest.originalPrice && <span className="text-lg text-slate-400 line-through">{eur(cheapest.originalPrice)}</span>}
                  {cheapest.discountPct > 0 && <span className="chip bg-rose-600 text-white">-{cheapest.discountPct}%</span>}</p>
                <p className="text-sm text-slate-600">te <b style={{ color: cheapest.chain.color }}>{cheapest.chain.name}</b> · {cheapest.branch.neighborhood ?? cheapest.branch.address}</p>
              </div>
              {avg != null && <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">Çmimi mesatar: <b>{eur(avg)}</b></p>}
              {priciest && priciest.price > cheapest.price && <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800">Kurseni deri në <b>{eur(priciest.price - cheapest.price)}</b> duke zgjedhur degën më të lirë.</p>}
            </div>
          ) : <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Ky produkt nuk gjendet në {cityName}. <Link className="font-semibold text-brand-700" href={qs({ nacional: "1" })}>Shiko në nivel kombëtar</Link></p>}
          <div className="mt-5 flex flex-wrap items-start gap-2">
            <AddToListButton productId={p.id} /><FavoriteButton productId={p.id} />
            {city && <PriceAlertButton productId={p.id} citySlug={city} />}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">Çmimet sipas degëve · {cityName}</h2>
          <form method="get" className="flex flex-wrap gap-2" aria-label="Filtro degët">
            {nationwide && <input type="hidden" name="nacional" value="1" />}
            <select name="chain" defaultValue={chainSlug ?? ""} className="input !w-auto" aria-label="Supermarketi"><option value="">Të gjithë marketet</option>{chainsHere.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
            <select name="rendit" defaultValue={sortDesc ? "shtrenjte" : "lire"} className="input !w-auto" aria-label="Rendit"><option value="lire">Nga më i lirë</option><option value="shtrenjte">Nga më i shtrenjtë</option></select>
            <button className="btn-ghost">Filtro</button>
          </form>
        </div>
        {offers.length === 0 ? <p className="text-sm text-slate-500">Asnjë degë nuk përputhet me filtrat.</p> : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>
                <th className="px-4 py-3">Supermarketi / dega</th><th className="px-4 py-3">Çmimi</th><th className="px-4 py-3">Më parë</th><th className="px-4 py-3">Zbritja</th><th className="px-4 py-3">Përditësimi</th></tr></thead>
              <tbody>
                {offers.map((o) => {
                  const isBest = cheapest && o.price === cheapest.price;
                  return (
                    <tr key={o.branch.id} className={`border-b border-slate-50 last:border-0 ${isBest ? "bg-brand-50/60" : ""}`}>
                      <td className="px-4 py-3"><Link href={`/marketet/${o.chain.slug}`} className="font-semibold hover:underline" style={{ color: o.chain.color }}>{o.chain.name}</Link>
                        <div className="text-xs text-slate-500">{o.branch.name}{nationwide ? ` · ${cityBySlug(o.branch.citySlug)?.name}` : ""}{o.branch.neighborhood ? ` · ${o.branch.neighborhood}` : ""}</div></td>
                      <td className="px-4 py-3"><span className="text-base font-extrabold">{eur(o.price)}</span>{isBest && <span className="chip ml-2 bg-brand-600 text-white">Më i lirë</span>}
                        {o.originalPrice && o.originalPrice > o.price && <span className="ml-2 text-xs font-semibold text-emerald-600" title="Çmimi ka rënë">↓</span>}
                        <div className="mt-1 h-1.5 w-32 rounded-full bg-slate-100"><div className="h-1.5 rounded-full" style={{ width: `${Math.max(8, (cheapest!.price / o.price) * 100)}%`, background: isBest ? "#16a34a" : "#94a3b8" }} /></div></td>
                      <td className="px-4 py-3 text-slate-400">{o.originalPrice ? <s>{eur(o.originalPrice)}</s> : "–"}</td>
                      <td className="px-4 py-3">{o.discountPct > 0 ? <span className="chip bg-rose-100 text-rose-700">-{o.discountPct}%{o.promoEndsAt ? ` · edhe ${daysLeft(o.promoEndsAt)} ditë` : ""}</span> : "–"}</td>
                      <td className="px-4 py-3"><FreshnessBadge offer={o} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {ds.isDemo && <p className="mt-2 text-xs text-amber-800">Çmimet e mësipërme janë DEMO (fiktive).</p>}
      </section>

      <section>
        <h2 className="section-title mb-3">Historiku i çmimit</h2>
        <div className="card p-4"><PriceChart points={history} /></div>
      </section>
      <p className="text-xs text-slate-400">Përditësuar së fundi: {cheapest ? dateSq(cheapest.updatedAt) : "–"}</p>
    </div>
  );
}
