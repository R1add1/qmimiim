"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Item = { id: string; name: string; brand: string; size: string; icon: string; price: number | null };
type BarcodeDetectorLike = { detect(src: HTMLVideoElement): Promise<{ rawValue: string }[]> };

export function SearchBar({ initial = "", large = false, autoFocus = false }: { initial?: string; large?: boolean; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [items, setItems] = useState<Item[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) { setItems([]); return; }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal }).then((r) => r.json()).then((d) => { setItems(d.items ?? []); setActive(-1); }).catch(() => {});
    }, 180);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function submit(e?: React.FormEvent) {
    e?.preventDefault(); setOpen(false);
    if (active >= 0 && items[active]) return router.push(`/produktet/${items[active].id}`);
    router.push(`/produktet${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  }

  function onKey(e: React.KeyboardEvent) {
    if (!open || items.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? items.length - 1 : a - 1)); }
    else if (e.key === "Escape") setOpen(false);
  }

  // Skanimi i barkodit me BarcodeDetector (Chrome/Android). Pa mbështetje -> mesazh.
  async function scan() {
    setScanMsg(null);
    const Detector = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => BarcodeDetectorLike }).BarcodeDetector;
    if (!Detector || !navigator.mediaDevices?.getUserMedia) return setScanMsg("Skanimi i barkodit nuk mbështetet në këtë shfletues. Provo Chrome në telefon ose shkruaj barkodin.");
    setScanning(true);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      const v = video.current!; v.srcObject = stream; await v.play();
      const det = new Detector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
      const started = Date.now();
      while (Date.now() - started < 30000) {
        const r = await det.detect(v).catch(() => []);
        if (r.length) { stream.getTracks().forEach((t) => t.stop()); setScanning(false); return router.push(`/produktet?q=${encodeURIComponent(r[0].rawValue)}`); }
        await new Promise((res) => setTimeout(res, 250));
        if (!video.current?.srcObject) return;
      }
      setScanMsg("Nuk u njoh asnjë barkod. Provo përsëri.");
    } catch { setScanMsg("Nuk u dha leje për kamerën."); }
    stream?.getTracks().forEach((t) => t.stop());
    setScanning(false);
  }
  function stopScan() { (video.current?.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop()); if (video.current) video.current.srcObject = null; setScanning(false); }

  return (
    <div ref={wrap} className="relative w-full">
      <form role="search" onSubmit={submit} className={`flex w-full items-center gap-2 rounded-2xl border border-slate-200 bg-white shadow-card transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100 ${large ? "p-2 pl-4" : "p-1 pl-3"}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input
          value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey} autoFocus={autoFocus}
          placeholder="Kërko produktin që dëshiron..." aria-label="Kërko produktin" role="combobox" aria-expanded={open && items.length > 0} aria-autocomplete="list" autoComplete="off"
          className={`min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400 ${large ? "py-2.5 text-base sm:text-lg" : "py-2 text-sm"}`}
        />
        <button type="button" onClick={scan} aria-label="Skano barkodin" title="Skano barkodin" className="shrink-0 rounded-xl p-2 text-lg hover:bg-slate-100"><span aria-hidden>📷</span></button>
        <button type="submit" className="btn-primary shrink-0">Kërko</button>
      </form>
      {open && items.length > 0 && (
        <ul role="listbox" className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white text-left text-slate-900 shadow-lift">
          {items.map((it, i) => (
            <li key={it.id} role="option" aria-selected={i === active}>
              <Link href={`/produktet/${it.id}`} onClick={() => setOpen(false)} className={`flex items-center gap-3 px-4 py-2.5 text-sm ${i === active ? "bg-brand-50" : "hover:bg-slate-50"}`}>
                <span className="text-xl" aria-hidden>{it.icon}</span>
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{it.name}</span><span className="block text-xs text-slate-500">{it.brand} · {it.size}</span></span>
                {it.price != null && <span className="font-bold text-brand-700">€{it.price.toFixed(2)}</span>}
              </Link>
            </li>
          ))}
          <li><button type="button" onClick={() => submit()} className="w-full border-t border-slate-100 px-4 py-2 text-left text-xs font-semibold text-brand-700 hover:bg-slate-50">Shiko të gjitha rezultatet për “{q.trim()}” →</button></li>
        </ul>
      )}
      {scanMsg && <p role="alert" className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{scanMsg}</p>}
      {scanning && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/80 p-4">
          <video ref={video} playsInline muted className="max-h-[70vh] w-full max-w-md rounded-2xl bg-black" />
          <p className="text-sm text-white">Drejtoje kamerën te barkodi…</p>
          <button onClick={stopScan} className="btn-ghost">Mbyll</button>
        </div>
      )}
    </div>
  );
}
