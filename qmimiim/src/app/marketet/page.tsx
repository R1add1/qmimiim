import type { Metadata } from "next";
import Link from "next/link";
import { getDataset, getSelectedCity } from "@/lib/data";
import { cityBySlug } from "@/lib/cities";

export const metadata: Metadata = { title: "Marketet" };
export const dynamic = "force-dynamic";

export default async function MarketsPage() {
  const [ds, city] = await Promise.all([getDataset(), getSelectedCity()]);
  const rows = ds.chains.map((c) => {
    const br = ds.branches.filter((b) => b.chainId === c.id && b.active);
    return { c, total: br.length, here: br.filter((b) => b.citySlug === city).length, cities: new Set(br.map((b) => b.citySlug)).size };
  });
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Marketet</h1>
      <p className="mt-1 text-sm text-slate-500">Zinxhirët e supermarketeve. Në {cityBySlug(city)?.name} janë të pranishëm {rows.filter((r) => r.here > 0).length} nga {rows.length}.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ c, total, here, cities }) => (
          <Link key={c.id} href={`/marketet/${c.slug}`} className="card group flex gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-extrabold text-white" style={{ background: c.color }}>{c.name[0]}</div>
            <div className="min-w-0">
              <h2 className="font-bold group-hover:text-brand-700">{c.name}</h2>
              <p className="line-clamp-2 text-sm text-slate-600">{c.description}</p>
              <p className="mt-2 text-xs text-slate-500">{total} degë · {cities} qytete</p>
              <p className={`mt-1 text-xs font-semibold ${here > 0 ? "text-brand-700" : "text-slate-400"}`}>{here > 0 ? `✓ ${here} në ${cityBySlug(city)?.name}` : `Nuk ka degë në ${cityBySlug(city)?.name}`}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
