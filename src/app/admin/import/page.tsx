import { requireAdmin } from "@/lib/admin";
import { ImportForm } from "@/components/ImportForm";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const { sb } = await requireAdmin();
  return (
    <div className="max-w-3xl space-y-5">
      <h2 className="section-title">Import masiv i çmimeve (CSV / Excel)</h2>
      <div className="card p-5 text-sm text-slate-700">
        <p>Ngarko një skedar <b>.csv</b> ose <b>.xlsx</b>. Rreshti i parë është koka. Kolonat:</p>
        <p className="mt-2 font-mono text-xs leading-relaxed">barkodi*, supermarketi*, qyteti*, cmimi*, dega, cmimi_i_meparshem, emri, marka, kategoria, madhesia, njesia</p>
        <p className="mt-2 text-xs text-slate-500">* të detyrueshme. Nëse <code>dega</code> mungon, çmimi vlen për të gjitha degët e atij marketi në atë qytet. Për produkte të reja (barkod që nuk ekziston) kërkohen edhe <code>emri</code>, <code>kategoria</code>, <code>njesia</code>. Çmimet e importuara regjistrohen si “i pa-verifikuar” derisa të verifikohen. Shembull: <a className="font-semibold text-brand-700 underline" href="/import-shembull.csv" download>import-shembull.csv</a></p>
      </div>
      {sb ? <ImportForm /> : <p className="text-sm text-slate-600">Konfiguro Supabase për të përdorur importin.</p>}
    </div>
  );
}
