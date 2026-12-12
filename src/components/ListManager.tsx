"use client";
import { useEffect, useMemo, useState } from "react";
import { useLists, writeLists } from "@/lib/lists-client";
import { createBrowser } from "@/lib/supabase/browser";
import type { BasketResult, BasketRow } from "@/lib/types";
import { eur } from "@/lib/format";

type Cat = { id: string; name: string; brand: string; size: string; icon: string };
const sbOn = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ë/g, "e").replace(/ç/g, "c");

export function ListManager({ catalog, cityName }: { catalog: Cat[]; cityName: string }) {
  const { state, update, uid } = useLists();
  const [q, setQ] = useState("");
  const [nationwide, setNationwide] = useState(false);
  const [res, setRes] = useState<BasketResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [shared, setShared] = useState<{ n: string; i: [string, number][] } | null>(null);
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("share");
    if (!s) return;
    try {
      const d = JSON.parse(decodeURIComponent(escape(atob(s)))) as { n: string; i: [string, number][] };
      if (typeof d.n === "string" && Array.isArray(d.i) && d.i.length <= 100) setShared({ n: d.n.slice(0, 60), i: d.i.filter((x) => typeof x[0] === "string" && Number.isInteger(x[1]) && x[1] >= 1 && x[1] <= 99) });
    } catch { /* link i dëmtuar */ }
  }, []);
  const byId = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);

  const active = state?.lists.find((l) => l.id === state.activeId);
  const itemsKey = JSON.stringify(active?.items ?? []);

  useEffect(() => {
    if (!active || active.items.length === 0) { setRes(null); return; }
    const ctrl = new AbortController();
    setLoading(true); setErr(null);
    fetch("/api/basket", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: active.items, city: nationwide ? "all" : undefined }), signal: ctrl.signal })
      .then(async (r) => { if (!r.ok) throw new Error((await r.json()).error ?? "Gabim"); return r.json(); })
      .then((d) => setRes(d)).catch((e) => { if (e.name !== "AbortError") setErr(e.message); })
      .finally(() => setLoading(false));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, nationwide]);

  if (!state || !active) return <div className="skeleton mt-6 h-64" />;

  const matches = q.trim() ? catalog.filter((c) => norm(`${c.name} ${c.brand}`).includes(norm(q.trim()))).slice(0, 6) : [];
  type Items = typeof active.items;
  const setItems = (fn: (items: Items) => Items) => update((s) => { const l = s.lists.find((x) => x.id === s.activeId)!; l.items = fn(l.items); });

  async function push() {
    setNote(null);
    if (!sbOn) return setNote("Ruajtja në llogari kërkon Supabase të konfiguruar.");
    const sb = createBrowser(); const { data } = await sb.auth.getUser();
    if (!data.user) return setNote("Hyr në llogari për ta ruajtur listën.");
    try {
      for (const l of state!.lists) {
        const { data: row, error } = await sb.from("shopping_lists").upsert({ id: l.id, user_id: data.user.id, name: l.name, updated_at: new Date().toISOString() }).select("id").single();
        if (error) throw error;
        await sb.from("shopping_list_items").delete().eq("list_id", row.id);
        if (l.items.length) { const { error: e2 } = await sb.from("shopping_list_items").insert(l.items.map((i) => ({ list_id: row.id, product_id: i.productId, quantity: i.qty }))); if (e2) throw e2; }
      }
      setNote("✓ Listat u ruajtën në llogarinë tënde.");
    } catch (e) { setNote(`Gabim: ${(e as Error).message}`); }
  }
  async function pull() {
    setNote(null);
    if (!sbOn) return setNote("Ngarkimi nga llogaria kërkon Supabase të konfiguruar.");
    const sb = createBrowser(); const { data } = await sb.auth.getUser();
    if (!data.user) return setNote("Hyr në llogari për të ngarkuar listat.");
    const { data: rows, error } = await sb.from("shopping_lists").select("id,name,shopping_list_items(product_id,quantity)").eq("user_id", data.user.id);
    if (error) return setNote(`Gabim: ${error.message}`);
    if (!rows?.length) return setNote("Nuk ke lista të ruajtura.");
    const lists = rows.map((r) => ({ id: r.id, name: r.name, items: (r.shopping_list_items as { product_id: string; quantity: number }[]).map((i) => ({ productId: i.product_id, qty: i.quantity })) }));
    writeLists({ lists, activeId: lists[0].id });
    setNote(`✓ U ngarkuan ${lists.length} lista.`);
  }

  function shareUrl() {
    const data = btoa(unescape(encodeURIComponent(JSON.stringify({ n: active!.name, i: active!.items.map((i) => [i.productId, i.qty]) }))));
    return `${window.location.origin}/lista?share=${encodeURIComponent(data)}`;
  }
  function shareWhatsApp() {
    const lines = active!.items.map((i) => `• ${i.qty}× ${byId.get(i.productId)?.name ?? "Produkt"}`).join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(`${active!.name} (QmimiIm)\n${lines}\n\n${shareUrl()}`)}`, "_blank", "noopener");
  }
  async function copyLink() {
    try { await navigator.clipboard.writeText(shareUrl()); setNote("✓ Linku u kopjua."); } catch { setNote(shareUrl()); }
  }

  const total = active.items.reduce((a, i) => a + i.qty, 0);
  return (
    <>
    {shared && (
      <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm text-slate-900">
        <span>Dikush ndau me ty listën <b>{shared.n}</b> ({shared.i.length} produkte).</span>
        <button className="btn-primary" onClick={() => { update((s) => { const id = uid(); s.lists.push({ id, name: shared.n, items: shared.i.filter(([pid]) => byId.has(pid)).map(([productId, qty]) => ({ productId, qty })) }); s.activeId = id; }); setShared(null); history.replaceState(null, "", "/lista"); }}>Shtoje te listat e mia</button>
      </div>
    )}
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {state.lists.map((l) => (
            <button key={l.id} onClick={() => update((s) => { s.activeId = l.id; })} className={`chip !px-3.5 !py-1.5 ${l.id === state.activeId ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-brand-50"}`}>{l.name} ({l.items.length})</button>
          ))}
          <button onClick={() => update((s) => { const id = uid(); s.lists.push({ id, name: `Lista ${s.lists.length + 1}`, items: [] }); s.activeId = id; })} className="chip !px-3.5 !py-1.5 border border-dashed border-slate-300 text-slate-600 hover:bg-slate-50">+ Listë e re</button>
        </div>

        <div className="card space-y-4 p-4">
          <div className="flex gap-2">
            <input aria-label="Emri i listës" value={active.name} maxLength={60} onChange={(e) => update((s) => { s.lists.find((l) => l.id === s.activeId)!.name = e.target.value; })} className="input font-semibold" />
            <button className="btn-ghost text-rose-600" onClick={() => { if (!confirm(`Të fshihet lista “${active.name}”?`)) return; update((s) => { s.lists = s.lists.filter((l) => l.id !== s.activeId); if (!s.lists.length) s.lists.push({ id: uid(), name: "Lista ime", items: [] }); s.activeId = s.lists[0].id; }); }}>Fshi</button>
          </div>

          <div className="relative">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Shto produkt (p.sh. qumësht)…" className="input" aria-label="Shto produkt" />
            {matches.length > 0 && (
              <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lift">
                {matches.map((m) => (
                  <li key={m.id}><button className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-brand-50" onClick={() => { setItems((it) => it.some((x) => x.productId === m.id) ? it.map((x) => x.productId === m.id ? { ...x, qty: Math.min(99, x.qty + 1) } : x) : [...it, { productId: m.id, qty: 1 }]); setQ(""); }}>
                    <span aria-hidden>{m.icon}</span><span className="flex-1">{m.name}</span><span className="text-xs text-slate-500">{m.size}</span></button></li>
                ))}
              </ul>
            )}
            {q.trim() && matches.length === 0 && <p className="mt-1 text-xs text-slate-500">Asnjë produkt nuk u gjet.</p>}
          </div>

          {active.items.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">Lista është bosh. Kërko një produkt më lart ose shto nga faqet e produkteve.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {active.items.map((it) => {
                const c = byId.get(it.productId);
                return (
                  <li key={it.productId} className="flex items-center gap-3 py-2.5">
                    <span className="text-2xl" aria-hidden>{c?.icon ?? "🛒"}</span>
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{c?.name ?? "Produkt i panjohur"}</p><p className="text-xs text-slate-500">{c?.size}</p></div>
                    <div className="flex items-center rounded-xl border border-slate-200">
                      <button aria-label="Pakëso" className="px-2.5 py-1 hover:bg-slate-50" onClick={() => setItems((l) => l.map((x) => x.productId === it.productId ? { ...x, qty: Math.max(1, x.qty - 1) } : x))}>−</button>
                      <span className="w-7 text-center text-sm font-semibold" aria-live="polite">{it.qty}</span>
                      <button aria-label="Shto" className="px-2.5 py-1 hover:bg-slate-50" onClick={() => setItems((l) => l.map((x) => x.productId === it.productId ? { ...x, qty: Math.min(99, x.qty + 1) } : x))}>+</button>
                    </div>
                    <button aria-label="Hiq" className="p-2 text-slate-400 hover:text-rose-600" onClick={() => setItems((l) => l.filter((x) => x.productId !== it.productId))}>✕</button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-xs text-slate-500">{active.items.length} produkte · {total} copë</p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <button onClick={() => window.print()} className="btn-ghost">🖨 Printo</button>
          <button onClick={shareWhatsApp} className="btn-ghost">💬 WhatsApp</button>
          <button onClick={copyLink} className="btn-ghost">🔗 Kopjo linkun</button>
          <button onClick={push} className="btn-ghost">☁ Ruaj në llogari</button>
          <button onClick={pull} className="btn-ghost">⬇ Ngarko nga llogaria</button>
        </div>
        {note && <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700" role="status">{note}</p>}
      </section>

      <section aria-live="polite">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">Shporta më e lirë</h2>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={nationwide} onChange={(e) => setNationwide(e.target.checked)} className="accent-brand-600" /> Krahaso kombëtarisht</label>
        </div>
        {!nationwide && <p className="mb-3 text-xs text-slate-500">Vetëm degët në {cityName}.</p>}
        {active.items.length === 0 ? <div className="card p-8 text-center text-sm text-slate-500">Shto produkte për të parë krahasimin.</div>
          : loading && !res ? <div className="skeleton h-48" />
          : err ? <p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{err}</p>
          : res ? <Result res={res} nationwide={nationwide} /> : null}
      </section>
    </div>
    </>
  );
}

function Result({ res, nationwide }: { res: BasketResult; nationwide: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const best = res.cheapest;
  const label = (r: BasketRow) => `${r.chain.name}${r.branch.neighborhood ? ` · ${r.branch.neighborhood}` : ""}${nationwide ? ` · ${r.branch.citySlug}` : ""}`;
  if (!best && res.incomplete.length === 0) return <div className="card p-6 text-center text-sm text-slate-600">Asnjë degë nuk ka produkte nga lista jote.</div>;
  return (
    <div className="space-y-4">
      {best ? (
        <div className="card border-brand-500 bg-brand-50/50 p-5 ring-4 ring-brand-100">
          <span className="chip bg-brand-600 text-white">🏆 Më e lira</span>
          <p className="mt-2 text-lg font-bold" style={{ color: best.chain.color }}>{label(best)}</p>
          <p className="text-4xl font-extrabold">{eur(best.total)}</p>
          {res.savingVsSecond != null && <p className="mt-1 text-sm text-slate-700">{eur(res.savingVsSecond)} më lirë se e dyta{res.savingVsMostExpensive != null && <> · deri në <b>{eur(res.savingVsMostExpensive)}</b> kursim kundrejt më të shtrenjtës</>}</p>}
        </div>
      ) : <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Asnjë degë nuk i ka të gjitha produktet. Shiko më poshtë shportat e paplota.</p>}

      {res.split && (
        <div className="card border-sky-300 bg-sky-50/60 p-4 text-slate-900">
          <span className="chip bg-sky-600 text-white">🛣️ Rruga më e lirë</span>
          <p className="mt-2 text-sm">Nëse blen çdo produkt aty ku është më lirë ({res.split.stores} degë): <b className="text-xl">{eur(res.split.total)}</b> · kursen edhe <b>{eur(res.split.saving)}</b> kundrejt shportës më të lirë me një market.</p>
          <ul className="mt-2 space-y-0.5 text-xs text-slate-600">
            {res.split.lines.map((l) => <li key={l.productId} className="flex justify-between gap-2"><span className="truncate">{l.qty}× {l.name} <span className="text-slate-400">→ {l.chainName}</span></span><span>{eur(l.sum)}</span></li>)}
          </ul>
          <p className="mt-2 text-xs text-slate-500">Ia vlen vetëm nëse kursimi justifikon udhëtimin në disa markete.</p>
        </div>
      )}

      {res.complete.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-2.5">Dega</th><th className="px-4 py-2.5 text-right">Totali</th><th className="px-4 py-2.5 text-right">Diferenca</th></tr></thead>
            <tbody>{res.complete.map((r, i) => (
              <tr key={r.branch.id} className={`cursor-pointer border-t border-slate-50 hover:bg-slate-50 ${i === 0 ? "bg-brand-50/60 font-semibold" : ""}`} onClick={() => setOpen(open === r.branch.id ? null : r.branch.id)}>
                <td className="px-4 py-2.5">{label(r)}{open === r.branch.id && <Lines row={r} />}</td><td className="px-4 py-2.5 text-right">{eur(r.total)}</td>
                <td className="px-4 py-2.5 text-right text-xs text-rose-600">{i === 0 ? "–" : `+${eur(r.total - best!.total)}`}</td></tr>))}</tbody></table>
        </div>
      )}

      {res.incomplete.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-bold text-slate-700">Shporta të paplota <span className="font-normal text-slate-500">(nuk krahasohen me ato të plota)</span></h3>
          <div className="space-y-2">
            {res.incomplete.map((r) => (
              <div key={r.branch.id} className="card p-3 text-sm">
                <div className="flex justify-between"><span className="font-semibold" style={{ color: r.chain.color }}>{label(r)}</span><span>{eur(r.total)} <span className="text-xs text-slate-500">pa {r.missing.length}</span></span></div>
                <p className="mt-1 text-xs text-amber-800">Mungojnë: {r.missing.map((m) => m.name).join(", ")}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Lines({ row }: { row: BasketRow }) {
  return (
    <ul className="mt-2 space-y-0.5 text-xs font-normal text-slate-600">
      {row.lines.map((l) => <li key={l.productId} className="flex justify-between"><span>{l.qty}× {l.name}</span><span>{eur(l.sum)}</span></li>)}
    </ul>
  );
}
