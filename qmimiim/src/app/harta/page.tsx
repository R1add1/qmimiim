import type { Metadata } from "next";
import Link from "next/link";
import { getLocations } from "@/lib/locations";
import { CITIES, cityBySlug } from "@/lib/cities";
import { BranchMapLoader } from "@/components/BranchMapLoader";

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
    </div>
  );
}
