import type { Metadata } from "next";
import Link from "next/link";
import { getDataset, getSelectedCity } from "@/lib/data";
import { offersFor, searchProducts } from "@/lib/compare";
import { cityBySlug } from "@/lib/cities";
import { eur } from "@/lib/format";

export const metadata: Metadata = { title: "Krahaso çmimet" };
export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;
const many = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ComparePage({ searchParams }: { searchParams: Promise<SP> }) {
  const [sp, ds, city] = await Promise.all([searchParams, getDataset(), getSelectedCity()]);
  const selectedIds = [...new Set(many(sp.p))].filter((id) => ds.products.some((p) => p.id === id)).slice(0, 8);
  const q = one(sp.q);
  const picked = selectedIds.map((id) => ds.products.find((p) => p.id === id)!);
  const suggestions = q ? searchProducts(ds, { q, city }).filter((v) => !selectedIds.includes(v.product.id)).slice(0, 8) : [];
  const href = (ids: string[], extra: Record<string, string> = {}) => {
    const u = new URLSearchParams(); ids.forEach((i) => u.append("p", i)); Object.entries(extra).forEach(([k, v]) => u.set(k, v)); return `/krahaso?${u}`;
  };

  // matricë: për çdo zinxhir në qytet, çmimi më i ulët i secilit produkt midis degëve të tij
  const chains = ds.chains.filter((c) => ds.branches.some((b) => b.chainId === c.id && b.active && b.citySlug === city));
  const cell = new Map<string, number>(); // chainId|productId -> çmimi
  for (const p of picked) for (const o of offersFor(ds, p.id, { city })) {
    const k = `${o.chain.id}|${p.id}`;
    if (!cell.has(k) || o.price < cell.get(k)!) cell.set(k, o.price);
  }
  const totals = chains.map((c) => {
    const have = picked.filter((p) => cell.has(`${c.id}|${p.id}`));
    return { c, total: have.reduce((a, p) => a + cell.get(`${c.id}|${p.id}`)!, 0), missing: picked.length - have.length };
  });
  const bestTotal = Math.min(...totals.filter((t) => t.missing === 0).map((t) => t.total));

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Krahaso çmimet</h1>
      <p className="mt-1 text-sm text-slate-500">Zgjidh produktet dhe shiko çmimin më të ulët të secilit market në {cityBySlug(city)?.name}.</p>

      <form method="get" className="mt-5 flex max-w-xl gap-2">
        {selectedIds.map((id) => <input key={id} type="hidden" name="p" value={id} />)}
        <input name="q" defaultValue={q} placeholder="Kërko produkt për të shtuar…" className="input" aria-label="Kërko produkt" />
        <button className="btn-primary">Kërko</button>
      </form>
      {q && (
        <div className="mt-3 flex flex-wrap gap-2">
          {suggestions.length === 0 && <p className="text-sm text-slate-500">Asnjë rezultat për “{q}”.</p>}
          {suggestions.map((v) => <Link key={v.product.id} href={href([...selectedIds, v.product.id])} className="chip !px-3 !py-1.5 bg-slate-100 text-slate-700 hover:bg-brand-100">+ {v.product.name}</Link>)}
        </div>
      )}
      {picked.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {picked.map((p) => <Link key={p.id} href={href(selectedIds.filter((i) => i !== p.id))} className="chip !px-3 !py-1.5 bg-brand-100 text-brand-800" title="Hiq">{p.name} ✕</Link>)}
          <Link href="/krahaso" className="chip !px-3 !py-1.5 text-slate-500 hover:underline">Pastro</Link>
        </div>
      )}

      {picked.length === 0 ? (
        <div className="card mt-8 p-10 text-center"><div className="text-5xl" aria-hidden>⚖️</div><p className="mt-2 font-semibold">Shto të paktën një produkt për ta krahasuar</p><p className="text-sm text-slate-500">Përdor kërkimin më lart.</p></div>
      ) : chains.length === 0 ? (
        <p className="mt-8 text-sm text-slate-500">Nuk ka markete të regjistruara në {cityBySlug(city)?.name}.</p>
      ) : (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Produkti</th>{chains.map((c) => <th key={c.id} className="px-4 py-3" style={{ color: c.color }}>{c.name}</th>)}</tr></thead>
            <tbody>
              {picked.map((p) => {
                const row = chains.map((c) => cell.get(`${c.id}|${p.id}`));
                const min = Math.min(...row.filter((x): x is number => x != null));
                return (
                  <tr key={p.id} className="border-b border-slate-50">
                    <td className="px-4 py-3 font-medium"><Link href={`/produktet/${p.id}`} className="hover:text-brand-700">{p.name}</Link><div className="text-xs text-slate-500">{p.size}</div></td>
                    {row.map((v, i) => <td key={chains[i].id} className={`px-4 py-3 ${v === min ? "bg-brand-50 font-extrabold text-brand-700" : ""}`}>{v != null ? eur(v) : <span className="text-slate-400">Nuk gjendet</span>}</td>)}
                  </tr>
                );
              })}
              <tr className="bg-slate-50 font-bold">
                <td className="px-4 py-3">Totali</td>
                {totals.map((t) => (
                  <td key={t.c.id} className={`px-4 py-3 ${t.missing === 0 && t.total === bestTotal ? "text-brand-700" : ""}`}>
                    {t.missing === 0 ? <>{eur(t.total)}{t.total === bestTotal && <span className="chip ml-2 bg-brand-600 text-white">Më i lirë</span>}</> : <span className="text-xs font-normal text-slate-500">I paplotë · mungojnë {t.missing}</span>}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">Çmimi shfaqur për secilin market është më i ulëti ndër degët e tij në qytet. Produktet që mungojnë nuk llogariten si €0.</p>
        </div>
      )}
    </div>
  );
}
