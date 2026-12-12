import Link from "next/link";
import { getDataset, getSelectedCity } from "@/lib/data";
import { activePromotions, calcBasket, searchProducts } from "@/lib/compare";
import { cityBySlug } from "@/lib/cities";
import { eur } from "@/lib/format";
import { ProductCard } from "@/components/ProductCard";
import { SearchBar } from "@/components/SearchBar";
import { Empty, SectionHead } from "@/components/Misc";
import { CATEGORIES } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [ds, citySlug] = await Promise.all([getDataset(), getSelectedCity()]);
  const city = cityBySlug(citySlug)!;
  const all = searchProducts(ds, { city: citySlug });
  const todaysOffers = activePromotions(ds, { city: citySlug }).sort((a, b) => b.discountPct - a.discountPct);
  const viewById = new Map(all.map((v) => [v.product.id, v]));
  const offerViews = [...new Map(todaysOffers.map((o) => [o.productId, viewById.get(o.productId)!])).values()].filter(Boolean);

  const popular = [...all].sort((a, b) => b.offers.length - a.offers.length).slice(0, 8); // proxy: sa degë e ofrojnë
  const biggestDiscounts = [...all].filter((v) => v.maxDiscount > 0).sort((a, b) => b.maxDiscount - a.maxDiscount).slice(0, 8);
  const newest = [...all].sort((a, b) => (b.product.createdAt ?? "").localeCompare(a.product.createdAt ?? "")).slice(0, 8);
  const bestSavings = [...all]
    .filter((v) => v.offers.length > 1)
    .map((v) => ({ v, save: v.offers[v.offers.length - 1].price - v.offers[0].price }))
    .sort((a, b) => b.save - a.save).slice(0, 8);

  const sample = popular.slice(0, 8).map((v) => ({ productId: v.product.id, qty: 1 }));
  const basket = calcBasket(ds, sample, citySlug);

  const cityBranches = ds.branches.filter((b) => b.citySlug === citySlug && b.active);
  const chainsHere = ds.chains
    .map((c) => ({ c, n: cityBranches.filter((b) => b.chainId === c.id).length }))
    .filter((x) => x.n > 0).sort((a, b) => b.n - a.n);

  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 px-5 py-10 text-white shadow-lift sm:px-10 sm:py-16">
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="relative mx-auto max-w-3xl text-center">
          <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">📍 {city.name} · krahaso {ds.chains.length} zinxhirë</p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">Ku është më lirë sot?</h1>
          <p className="mx-auto mt-3 max-w-xl text-brand-50 sm:text-lg">Krahaso çmimet e supermarketeve në {city.name}, gjej ofertat dhe shportën më të lirë.</p>
          <div className="mt-7 text-slate-900"><SearchBar large /></div>
          <p className="mt-3 text-xs text-brand-100">Kërko sipas emrit, markës, kategorisë ose barkodit</p>
        </div>
      </section>

      <section aria-label="Kategoritë">
        <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/produktet?category=${c.slug}`} className="card flex shrink-0 items-center gap-2 px-4 py-2.5 text-sm font-medium transition hover:border-brand-500 hover:bg-brand-50">
              <span aria-hidden>{c.icon}</span>{c.name}
            </Link>
          ))}
        </div>
      </section>

      {all.length === 0 ? (
        <Empty title={`Ende nuk kemi çmime për ${city.name}`} hint="Provo një komunë tjetër nga zgjedhësi i lokacionit, ose krahaso në nivel kombëtar." href="/produktet?nacional=1" cta="Krahaso kombëtarisht" />
      ) : (
        <>
          <Section title="Ofertat e sotme" href="/ofertat" sub={`Promocione aktive në ${city.name}`} views={offerViews.slice(0, 8)} empty="Nuk ka promocione aktive sot." />
          <Section title="Produktet më të kërkuara" views={popular} sub="Produktet me disponueshmërinë më të madhe në degët e qytetit" />
          <Section title="Produktet me zbritjet më të mëdha" href="/ofertat?sort=discount" views={biggestDiscounts} empty="Nuk ka zbritje aktive." />

          <section>
            <SectionHead title="Ku është më lirë?" sub={`Shporta shembull me ${sample.length} produkte të zakonshme në ${city.name}`} />
            {basket.complete.length === 0 ? (
              <p className="text-sm text-slate-500">Nuk ka degë me të gjitha produktet e shportës shembull.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {basket.complete.slice(0, 3).map((r, i) => (
                  <div key={r.branch.id} className={`card p-5 ${i === 0 ? "border-brand-500 ring-4 ring-brand-100" : ""}`}>
                    {i === 0 && <span className="chip mb-2 bg-brand-600 text-white">Më e lira</span>}
                    <p className="font-bold" style={{ color: r.chain.color }}>{r.chain.name}</p>
                    <p className="text-xs text-slate-500">{r.branch.neighborhood ?? r.branch.address}</p>
                    <p className="mt-2 text-3xl font-extrabold">{eur(r.total)}</p>
                    {i > 0 && <p className="text-xs text-rose-600">+{eur(r.total - basket.complete[0].total)} kundrejt më të lirës</p>}
                  </div>
                ))}
              </div>
            )}
            <Link href="/lista" className="btn-primary mt-4">Llogarit shportën time →</Link>
          </section>

          <section>
            <SectionHead title="Marketet më të njohura" href="/marketet" sub={`Të pranishme në ${city.name}`} />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {chainsHere.map(({ c, n }) => (
                <Link key={c.id} href={`/marketet/${c.slug}`} className="card p-4 text-center transition hover:-translate-y-0.5 hover:shadow-lift">
                  <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-extrabold text-white" style={{ background: c.color }}>{c.name[0]}</div>
                  <p className="text-sm font-semibold">{c.name}</p>
                  <p className="text-xs text-slate-500">{n} {n === 1 ? "degë" : "degë"}</p>
                </Link>
              ))}
            </div>
          </section>

          <Section title="Produktet e reja" views={newest} />
          <section>
            <SectionHead title="Produktet me çmimet më të mira" sub="Ku kurseni më shumë duke zgjedhur degën e duhur" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {bestSavings.map(({ v, save }) => (
                <div key={v.product.id} className="relative">
                  <ProductCard view={v} />
                  <span className="chip absolute bottom-[4.2rem] right-5 bg-brand-100 text-brand-700">kurseni {eur(save)}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Section({ title, sub, href, views, empty }: { title: string; sub?: string; href?: string; views: Awaited<ReturnType<typeof searchProducts>>; empty?: string }) {
  return (
    <section>
      <SectionHead title={title} href={href} sub={sub} />
      {views.length === 0 ? (
        <p className="text-sm text-slate-500">{empty ?? "Asgjë për të shfaqur."}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {views.map((v) => <ProductCard key={v.product.id} view={v} />)}
        </div>
      )}
    </section>
  );
}
