"use client";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { MapPoint } from "@/lib/locations";

const COLORS: Record<string, string> = { "viva-fresh-store": "#16a34a", "meridian-express": "#0ea5e9", etc: "#f97316", interex: "#dc2626", spar: "#15803d", "albi-market": "#7c3aed" };
const esc = (s: string | null) => (s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export default function BranchMap({ points, center, zoom }: { points: MapPoint[]; center: [number, number]; zoom: number }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    (async () => {
      const L = (await import("leaflet")).default;
      if (!el.current) return;
      map = L.map(el.current, { scrollWheelZoom: true }).setView(center, zoom);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors" }).addTo(map);
      const group = L.featureGroup();
      for (const p of points) {
        const color = COLORS[p.chain] ?? "#64748b";
        L.marker([p.lat, p.lng], { icon: L.divIcon({ className: "", iconSize: [18, 18], iconAnchor: [9, 9], html: `<span style="display:block;width:18px;height:18px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></span>` }) })
          .bindPopup(`<strong>${esc(p.name)}</strong><br>${esc(p.chainName)}<br>${esc(p.address ?? "")}${p.hours ? `<br>🕗 ${esc(p.hours)}` : ""}${p.phone ? `<br>☎ ${esc(p.phone)}` : ""}<br><a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}">Udhëzime →</a>`)
          .addTo(group);
      }
      group.addTo(map);
      if (points.length > 1) map.fitBounds(group.getBounds().pad(0.1), { maxZoom: 14 });
    })();
    return () => { map?.remove(); };
  }, [points, center, zoom]);
  return <div ref={el} className="h-[70vh] min-h-[420px] w-full overflow-hidden rounded-2xl border border-slate-200" role="application" aria-label="Harta e degëve" />;
}
