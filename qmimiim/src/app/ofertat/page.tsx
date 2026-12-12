import type { Metadata } from "next";
import Link from "next/link";
import { getDataset, getSelectedCity } from "@/lib/data";
import { activePromotions } from "@/lib/compare";
import { cityBySlug } from "@/lib/cities";
import { CATEGORIES } from "@/lib/demo-data";
import { daysLeft, eur } from "@/lib/format";
import { AddToListButton } from "@/components/ProductActions";
import { Empty } from "@/components/Misc";

export const metadata: Metadata = { title: "Ofertat" };
export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function OffersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const [sp, ds, selected] = await Promise.all([searchParams, getDataset(), getSelectedCity()]);
  const chain = one(sp.chain) || undefined, category = one(sp.category) || undefined;
  const sort = one(sp.sort) ?? "discount";
  const nationwide = one(sp.nacional) === "1";
  const city = nationwide ? null : selected;
  const list = activePromotions(ds, { city, chain, category });
  const now = Date.now();
  const sorted = [...list].sort((a, b) => {
    if (sort === "new") return Date.parse(b.promoStartsAt!) - Date.parse(a.promoStartsAt!);
    if (sort === "expiring") return Date.parse(a.promoEndsAt!) - Date.parse(b.promoEndsAt!);
    return b.discountPct - a.discountPct;
  });
  const chainsHere = ds.chains.filter((c) => ds.branches.some((b) => b.chainId === c.id && (!city || b.citySlug === city)));
  const tab = (s: string, label: string) => (
    <Link key={s} href={`/ofertat?${new URLSearchParams({ sort: s, ...(chain ? { chain } : {}), ...(category ? { category } : {}), ...(nationwide ? { nacional: "1" } : {}) })}`}
      className={`chip !px-3.5 !py-1.5 ${sort === s ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-brand-50"}`}>{label}</Link>
  );

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Ofertat</h1>
      <p className="mt-1 text-sm text-slate-500">{sorted.length} promocione aktive · {nationwide ? "Të gjitha komunat" : cityBySlug(selected)?.name} · <Link className="font-semibold text-brand-700 hover:underline" href={nationwide ? "/ofertat" : "/ofertat?nacional=1"}>{nationwide ? "Vetëm qyteti im" : "Shfaq kombëtarisht"}</Link></p>
      <div className="mt-4 flex flex-wrap gap-2">{tab("discount", "Zbritjet më të mëdha")}{tab("new", "Të reja")}{tab("expiring", "Po skadojnë")}</div>
      <form method="get" className="mt-4 flex flex-wrap gap-2">
        <input type="hidden" name="sort" value={sort} />{nationwide && <input type="hidden" name="nacional" value="1" />}
        <select name="chain" defaultValue={chain ?? ""} className="input !w-auto" aria-label="Supermarketi"><option value="">Të gjithë marketet</option>{chainsHere.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>
        <select name="category" defaultValue={category ?? ""} className="input !w-auto" aria-label="Kategoria"><option value="">Të gjitha kategoritë</option>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
        <button className="btn-primary">Filtro</button>
      </form>
      <div className="mt-6">
        {sorted.length === 0 ? <Empty title="Nuk ka oferta aktive" hint="Provo një filtër tjetër ose një komunë tjetër." href="/ofertat" cta="Pastro filtrat" /> : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {sorted.map((o) => {
              const left = daysLeft(o.promoEndsAt!, now);
              return (
                <article key={o.branch.id + o.productId} className="card animate-fade-up flex flex-col p-4">
                  <div className="flex items-start justify-between"><span className="chip bg-rose-600 text-white">-{o.discountPct}%</span>
                    {Date.parse(o.promoStartsAt!) > now - 3 * 86_400_000 && <span className="chip bg-sky-100 text-sky-700">E re</span>}</div>
                  <Link href={`/produktet/${o.productId}`} className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm font-semibold hover:text-brand-700">{o.product.name}</Link>
                  <p className="text-xs text-slate-500">{o.product.size}</p>
                  <p className="mt-2"><b className="text-xl">{eur(o.price)}</b> <s className="text-sm text-slate-400">{eur(o.originalPrice!)}</s></p>
                  <p className="text-xs font-semibold" style={{ color: o.chain.color }}>{o.chain.name}</p>
                  <p className="text-xs text-slate-500">{o.branch.name} · {cityBySlug(o.branch.citySlug)?.name}</p>
                  <p className={`mt-1 text-xs ${left <= 2 ? "font-semibold text-orange-600" : "text-slate-500"}`}>⏳ {left === 0 ? "Skadon sot" : `Edhe ${left} ditë`}</p>
                  <div className="mt-3"><AddToListButton productId={o.productId} compact /></div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
