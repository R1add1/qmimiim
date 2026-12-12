"use client";
import { useState } from "react";
import { haversineKm } from "@/lib/cities";
import type { MapPoint } from "@/lib/locations";

export function NearbyList({ points }: { points: MapPoint[] }) {
  const [list, setList] = useState<(MapPoint & { km: number })[] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function locate() {
    if (!navigator.geolocation) return setMsg("Shfletuesi nuk e mbështet gjeolokacionin.");
    setBusy(true); setMsg(null);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const { latitude: la, longitude: ln } = p.coords;
        setList(points.map((x) => ({ ...x, km: haversineKm(la, ln, x.lat, x.lng) })).sort((a, b) => a.km - b.km).slice(0, 8));
        setBusy(false);
      },
      () => { setBusy(false); setMsg("Nuk u dha leje për lokacionin."); },
      { timeout: 8000 },
    );
  }

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={locate} disabled={busy} className="btn-primary">{busy ? "Po kërkoj…" : "📍 Më afër meje"}</button>
        {msg && <span className="text-sm text-amber-700">{msg}</span>}
      </div>
      {list && (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {list.map((p) => (
            <li key={p.id} className="card flex items-center justify-between gap-3 p-3 text-sm">
              <div className="min-w-0"><p className="truncate font-semibold">{p.name}</p><p className="truncate text-xs text-slate-500">{p.chainName}{p.address ? ` · ${p.address}` : ""}</p></div>
              <div className="shrink-0 text-right"><p className="font-bold text-brand-700">{p.km < 1 ? `${Math.round(p.km * 1000)} m` : `${p.km.toFixed(1)} km`}</p>
                <a className="text-xs font-semibold text-brand-700 hover:underline" target="_blank" rel="noopener" href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`}>Udhëzime</a></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
