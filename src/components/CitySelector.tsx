"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { CITIES, CITY_COOKIE, cityBySlug, nearestCity } from "@/lib/cities";
import { createBrowser } from "@/lib/supabase/browser";

export function CitySelector({ current, supabase }: { current: string; supabase: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const city = cityBySlug(current);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return CITIES.filter((c) => !n || c.name.toLowerCase().includes(n) || c.slug.includes(n));
  }, [q]);

  async function choose(slug: string) {
    document.cookie = `${CITY_COOKIE}=${slug}; path=/; max-age=31536000; samesite=lax`;
    if (supabase) {
      try {
        const sb = createBrowser();
        const { data } = await sb.auth.getUser();
        if (data.user) {
          const { data: row } = await sb.from("cities").select("id").eq("slug", slug).maybeSingle();
          if (row) await sb.from("user_profiles").update({ city_id: row.id }).eq("id", data.user.id);
        }
      } catch { /* cookie mjafton */ }
    }
    setOpen(false);
    router.refresh();
  }

  function detect() {
    if (!navigator.geolocation) { setMsg("Shfletuesi nuk e mbështet gjeolokacionin. Zgjidh manualisht."); return; }
    setBusy(true); setMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = nearestCity(pos.coords.latitude, pos.coords.longitude);
        setBusy(false);
        choose(c.slug);
      },
      () => { setBusy(false); setMsg("Nuk u dha leje për lokacionin. Zgjidh komunën manualisht."); },
      { timeout: 8000, maximumAge: 600000 },
    );
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-500 hover:bg-brand-50" aria-haspopup="dialog">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
        <span className="hidden text-slate-500 sm:inline">Lokacioni yt:</span>
        <span className="font-semibold">{city?.name ?? "Zgjidh"}</span>
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => setOpen(false)} role="dialog" aria-modal="true" aria-label="Zgjidh komunën">
          <div className="animate-fade-up flex max-h-[88vh] w-full max-w-2xl flex-col rounded-t-3xl bg-white p-5 shadow-lift sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Zgjidh komunën tënde</h2>
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Mbyll">✕</button>
            </div>
            <button onClick={detect} disabled={busy} className="btn-primary mb-3 w-full">{busy ? "Po zbuloj…" : "📍 Zbulo lokacionin tim"}</button>
            {msg && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{msg}</p>}
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kërko komunën…" className="input mb-3" />
            <div className="grid min-h-0 flex-1 grid-cols-2 content-start gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
              {list.map((c) => (
                <button key={c.slug} onClick={() => choose(c.slug)} className={`rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition hover:border-brand-500 hover:bg-brand-50 ${c.slug === current ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200"}`}>
                  {c.name}
                </button>
              ))}
              {list.length === 0 && <p className="col-span-full py-6 text-center text-sm text-slate-500">Asnjë komunë nuk u gjet.</p>}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
