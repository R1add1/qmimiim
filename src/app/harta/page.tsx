import type { Metadata } from "next";
import Link from "next/link";
import { getLocations } from "@/lib/locations";
import { CITIES, cityBySlug } from "@/lib/cities";
import { BranchMapLoader } from "@/components/BranchMapLoader";
import { NearbyList } from "@/components/NearbyList";
import { getOfficialLocations } from "@/lib/official";

export const metadata: Metadata = { title: "Harta e marketeve" };
export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function MapPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const loc = await getLocations();
  const city = cityBySlug(one(sp.qyteti))?.slug, chain = one(sp.chain);
  const points = loc.points.filter((p) => (!city || p.city === city) && (!chain || p.chain === chain));
  const chains = [...new Map(loc.points.map((p) => [p.chain, p.chainName])).entries()];
  const c = cityBySlug(city);
  const official = getOfficialLocations();
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Harta e marketeve</h1>
      <p className="mt-1 text-sm text-slate-500">{points.length} pika{c ? ` në ${c.name}` : " në të gjithë Kosovën"}.</p>
      {loc.source === "demo" && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Po shfaqen pika <b>DEMO fiktive</b>. Për pikat reale ekzekuto <code>npm run osm:fetch</code> në kompjuterin tënd (shih README), pastaj rifresko.</p>}
      {loc.source === "osm" && <p className="mt-3 text-xs text-slate-500">Burimi: OpenStreetMap contributors (ODbL), marrë më {loc.fetchedAt?.slice(0, 10)}. Mund të mungojnë disa pika ose adresa; çmimet nuk janë të përfshira.</p>}
      <form method="get" className="my-4 flex flex-wrap gap-2">
        <select name="qyteti" defaultValue={city ?? ""} className="input !w-auto" aria-label="Komuna"><option value="">Gjithë Kosova</option>{CITIES.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select>
        <select name="chain" defaultValue={chain ?? ""} className="input !w-auto" aria-label="Marketi"><option value="">Të gjitha marketet</option>{chains.map(([s, n]) => <option key={s} value={s}>{n}</option>)}</select>
        <button className="btn-primary">Filtro</button><Link href="/harta" className="btn-ghost">Pastro</Link>
      </form>
      <BranchMapLoader key={`${city}-${chain}`} points={points} center={c ? [c.lat, c.lng] : [42.6, 20.9]} zoom={c ? 12 : 8} />
      <NearbyList points={points} />

      {official.chains.length > 0 && (
        <section className="mt-10">
          <h2 className="section-title">Pikat sipas faqeve zyrtare</h2>
          <p className="mt-1 text-sm text-slate-500">Të mbledhura nga faqet zyrtare të marketeve ({official.fetchedAt}). Disa zinxhirë nuk i publikojnë dyqanet një nga një.</p>
          <div className="mt-4 space-y-3">
            {official.chains.map((ch) => {
              const rows = ch.branches.filter((b) => !city || b.city === city);
              return (
                <details key={ch.slug} className="card p-4" open={rows.length > 0 && !!city}>
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 font-semibold">
                    <span>{ch.name} <span className="font-normal text-slate-500">· {ch.branches.length > 0 ? `${rows.length}${city ? ` në ${c?.name}` : ""} nga ${ch.branches.length} të listuara` : "lista nuk publikohet"}</span></span>
                    {ch.officialCount != null && <span className="chip bg-slate-100 text-slate-600">Zyrtarisht: {String(ch.officialCount)}</span>}
                  </summary>
                  {ch.branches.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-600">Faqja zyrtare nuk i liston dyqanet një nga një. Shih <a className="font-semibold text-brand-700 underline" href={ch.source} target="_blank" rel="noopener">burimin zyrtar</a> ose përdor hartën më lart (OpenStreetMap).</p>
                  ) : rows.length === 0 ? <p className="mt-3 text-sm text-slate-500">Asnjë pikë e listuar në këtë komunë.</p> : (
                    <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm">
                      <thead className="text-xs uppercase text-slate-500"><tr><th className="py-1.5 pr-3">Komuna</th><th className="py-1.5 pr-3">Adresa</th><th className="py-1.5 pr-3">Telefoni</th><th /></tr></thead>
                      <tbody>{rows.map((b, i) => (
                        <tr key={i} className="border-t border-slate-100"><td className="py-1.5 pr-3">{cityBySlug(b.city)?.name ?? b.city}</td><td className="py-1.5 pr-3">{b.address}{b.note ? <span className="block text-xs text-slate-400">{b.note}</span> : null}</td><td className="py-1.5 pr-3">{b.phone ?? "–"}</td>
                          <td className="py-1.5 text-right"><a className="font-semibold text-brand-700 hover:underline" target="_blank" rel="noopener" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ch.name} ${b.address} ${cityBySlug(b.city)?.name ?? ""} Kosovë`)}`}>Hape në hartë</a></td></tr>))}</tbody>
                    </table><p className="mt-2 text-xs text-slate-400">Burimi: <a className="underline" href={ch.source} target="_blank" rel="noopener">{ch.source}</a></p></div>
                  )}
                </details>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
