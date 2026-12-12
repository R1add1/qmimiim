// Merr dyqanet/supermarketet e Kosovës nga OpenStreetMap (të dhëna të hapura, licenca ODbL).
// Ekzekuto në kompjuterin tënd:  npm run osm:fetch
import { writeFileSync } from "node:fs";
import { CITIES } from "../src/lib/cities.ts";
// @ts-expect-error – modul .mjs pa tipa
import { OTHER, cityFor, matchChain } from "./osm-lib.mjs";

const QUERY = `[out:json][timeout:120];
area["ISO3166-1"="XK"]->.a;
( nwr["shop"="supermarket"](area.a); nwr["shop"="convenience"]["name"](area.a); );
out center tags;`;
const MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];

async function run() {
  let json: { elements: any[] } | null = null; // eslint-disable-line @typescript-eslint/no-explicit-any
  for (const url of MIRRORS) {
    try {
      console.log("Po pyes", url, "…");
      const r = await fetch(url, { method: "POST", body: new URLSearchParams({ data: QUERY }), headers: { "User-Agent": "QmimiIm/0.1 (price comparison; contact: local)" } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      json = await r.json();
      break;
    } catch (e) { console.warn("  dështoi:", (e as Error).message); }
  }
  if (!json) { console.error("Asnjë server Overpass nuk u përgjigj. Provo përsëri pas pak."); process.exit(1); }

  const out = [];
  for (const el of json.elements) {
    const lat = el.lat ?? el.center?.lat, lng = el.lon ?? el.center?.lon, t = el.tags ?? {};
    if (lat == null || lng == null) continue;
    const chain = matchChain(t) ?? OTHER;
    const street = [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
    out.push({
      osmId: `${el.type}/${el.id}`, name: t.name ?? t.brand ?? chain.name, chain: chain.slug, chainName: chain.name,
      city: cityFor(t, lat, lng, CITIES), address: street || t["addr:full"] || null, lat: +lat.toFixed(6), lng: +lng.toFixed(6),
      phone: t.phone ?? t["contact:phone"] ?? null, hours: t.opening_hours ?? null,
    });
  }
  writeFileSync(new URL("../data/osm-branches.json", import.meta.url), JSON.stringify({ source: "OpenStreetMap contributors (ODbL)", fetchedAt: new Date().toISOString(), branches: out }, null, 1));
  const by = out.reduce<Record<string, number>>((a, b) => ({ ...a, [b.chainName]: (a[b.chainName] ?? 0) + 1 }), {});
  console.log(`✓ ${out.length} pika u ruajtën te data/osm-branches.json`); console.table(by);
}
run();
