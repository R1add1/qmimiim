"use client";
import { useState } from "react";

type Resp = { error?: string; mode?: string; total?: number; validPrices?: number; newProducts?: number; errorCount?: number; errors?: { row: number; message: string }[]; warnings?: { row: number; message: string }[]; imported?: number };

export function ImportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [res, setRes] = useState<Resp | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function run(mode: "validate" | "commit") {
    if (!file) return;
    setBusy(mode); setRes(null);
    const fd = new FormData(); fd.set("file", file); fd.set("mode", mode);
    try {
      const r = await fetch("/api/admin/import", { method: "POST", body: fd });
      setRes(await r.json());
    } catch { setRes({ error: "Lidhja dështoi." }); } finally { setBusy(null); }
  }

  return (
    <div className="card space-y-4 p-5">
      <input type="file" accept=".csv,.txt,.xlsx" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setRes(null); }} className="input" aria-label="Skedari" />
      <div className="flex gap-2">
        <button disabled={!file || !!busy} onClick={() => run("validate")} className="btn-ghost">{busy === "validate" ? "Po validoj…" : "1. Valido (pa ruajtur)"}</button>
        <button disabled={!file || !!busy || !res || !!res.error || res.mode !== "validate" || !res.validPrices} onClick={() => run("commit")} className="btn-primary">{busy === "commit" ? "Po importoj…" : "2. Importo rreshtat e vlefshëm"}</button>
      </div>
      {res?.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{res.error}</p>}
      {res && !res.error && (
        <div role="status" className="space-y-3 text-sm">
          {res.mode === "commit" && <p className="rounded-xl bg-brand-50 p-3 font-semibold text-brand-800">✓ U importuan {res.imported} çmime.</p>}
          <p>Rreshta: <b>{res.total}</b> · çmime të vlefshme: <b>{res.validPrices}</b> · produkte të reja: <b>{res.newProducts}</b> · gabime: <b className={res.errorCount ? "text-rose-600" : ""}>{res.errorCount}</b></p>
          {!!res.errors?.length && <div className="max-h-64 overflow-auto rounded-xl border border-rose-100"><table className="w-full text-left text-xs"><thead className="bg-rose-50"><tr><th className="px-3 py-2">Rreshti</th><th className="px-3 py-2">Gabimi</th></tr></thead><tbody>{res.errors.map((e, i) => <tr key={i} className="border-t border-rose-50"><td className="px-3 py-1.5">{e.row}</td><td className="px-3 py-1.5">{e.message}</td></tr>)}</tbody></table></div>}
          {!!res.warnings?.length && <ul className="list-disc pl-5 text-xs text-amber-800">{res.warnings.map((w, i) => <li key={i}>Rreshti {w.row}: {w.message}</li>)}</ul>}
          {res.mode === "validate" && !!res.errorCount && <p className="text-xs text-slate-500">Rreshtat me gabime do të anashkalohen gjatë importit.</p>}
        </div>
      )}
    </div>
  );
}
