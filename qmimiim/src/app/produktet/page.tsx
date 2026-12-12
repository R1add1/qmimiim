import type { Metadata } from "next";
import Link from "next/link";
import { getDataset, getSelectedCity } from "@/lib/data";
import { searchProducts, type Filters } from "@/lib/compare";
import { NEIGHBORHOODS, cityBySlug } from "@/lib/cities";
import { CATEGORIES } from "@/lib/demo-data";
import { ProductCard } from "@/components/ProductCard";
import { Empty } from "@/components/Misc";

export const metadata: Metadata = { title: "Produktet" };
export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const num = (v?: string) => (v && v.trim() !== "" && !Number.isNaN(Number(v)) ? Number(v) : undefined);

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [ds, selected] = await Promise.all([getDataset(), getSelectedCity()]);
  const nationwide = one(sp.nacional) === "1";
  const city = nationwide ? null : selected;
  const f: Filters = {
    q: one(sp.q), city, category: one(sp.category) || undefined, chain: one(sp.chain) || undefined,
    neighborhood: one(sp.hood) || undefined, min: num(one(sp.min)), max: num(one(sp.max)),
    onlyDiscount: one(sp.discount) === "1", includeUnavailable: one(sp.availability) === "all",
    sort: (one(sp.sort) as Filters["sort"]) ?? "cheap",
  };
  const results = searchProducts(ds, f);
  const chainsHere = ds.chains.filter((c) => ds.branches.some((b) => b.chainId === c.id && (!city || b.citySlug === city)));
  const hoods = city ? (NEIGHBORHOODS[city] ?? []) : [];
  const cityName = city ? cityBySlug(city)?.name : "Të gjitha komunat";

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{f.q ? `Rezultatet për “${f.q}”` : "Produktet"}</h1>
      <p className="mt-1 text-sm text-slate-500">
        {results.length} produkte · {cityName}
        {nationwide ? <> · <Link className="font-semibold text-brand-700 hover:underline" href="/produktet">Kthehu te qyteti im</Link></> : <> · <Link className="font-semibold text-brand-700 hover:underline" href={`/produktet?${new URLSearchParams({ ...(f.q ? { q: f.q } : {}), nacional: "1" })}`}>Krahaso kombëtarisht</Link></>}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <form method="get" className="card h-fit space-y-4 p-4 lg:sticky lg:top-24" aria-label="Filtrat">
          {nationwide && <input type="hidden" name="nacional" value="1" />}
          <div><label className="label" htmlFor="q">Kërko</label><input id="q" name="q" defaultValue={f.q} placeholder="Emër, markë, barkod…" className="input" /></div>
          <div><label className="label" htmlFor="category">Kategoria</label>
            <select id="category" name="category" defaultValue={f.category ?? ""} className="input"><option value="">Të gjitha</option>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
          <div><label className="label" htmlFor="chain">Supermarketi</label>
            <select id="chain" name="chain" defaultValue={f.chain ?? ""} className="input"><option value="">Të gjithë</option>{chainsHere.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select></div>
          {hoods.length > 0 && <div><label className="label" htmlFor="hood">Lagjja</label>
            <select id="hood" name="hood" defaultValue={f.neighborhood ?? ""} className="input"><option value="">Të gjitha</option>{hoods.map((h) => <option key={h}>{h}</option>)}</select></div>}
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label" htmlFor="min">Çmimi min €</label><input id="min" name="min" type="number" step="0.01" min="0" defaultValue={f.min} className="input" /></div>
            <div><label className="label" htmlFor="max">Çmimi max €</label><input id="max" name="max" type="number" step="0.01" min="0" defaultValue={f.max} className="input" /></div>
          </div>
          <div><label className="label" htmlFor="sort">Rendit</label>
            <select id="sort" name="sort" defaultValue={f.sort} className="input">
              <option value="cheap">Nga më i lirë</option><option value="expensive">Nga më i shtrenjtë</option>
              <option value="discount">Zbritja më e madhe</option><option value="name">Emri A–Z</option></select></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="discount" value="1" defaultChecked={f.onlyDiscount} className="accent-brand-600" /> Vetëm me zbritje</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="availability" value="all" defaultChecked={f.includeUnavailable} className="accent-brand-600" /> Shfaq edhe të padisponueshmit</label>
          <div className="flex gap-2"><button className="btn-primary flex-1">Apliko</button><Link href={nationwide ? "/produktet?nacional=1" : "/produktet"} className="btn-ghost">Pastro</Link></div>
        </form>

        <div>
          {results.length === 0 ? (
            <Empty title="Asnjë produkt nuk u gjet" hint="Provo me fjalë tjetër, hiq filtrat ose krahaso kombëtarisht." href="/produktet" cta="Pastro filtrat" />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {results.slice(0, 120).map((v) => <ProductCard key={v.product.id} view={v} nationwide={nationwide} />)}
            </div>
          )}
          {results.length > 120 && <p className="mt-4 text-center text-sm text-slate-500">U shfaqën 120 nga {results.length}. Saktëso kërkimin për më pak rezultate.</p>}
        </div>
      </div>
    </div>
  );
}
