import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getDataset } from "./data";

export type MapPoint = { id: string; name: string; chain: string; chainName: string; city: string; address: string | null; lat: number; lng: number; phone: string | null; hours: string | null };
export type Locations = { points: MapPoint[]; source: "osm" | "supabase" | "demo"; fetchedAt?: string };

/** Pikat për hartën: Supabase (nëse konfiguruar) → OSM (data/osm-branches.json) → DEMO. */
export async function getLocations(): Promise<Locations> {
  const ds = await getDataset();
  if (!ds.isDemo) {
    const chains = new Map(ds.chains.map((c) => [c.id, c]));
    return { source: "supabase", points: ds.branches.filter((b) => b.lat != null && b.lng != null && chains.has(b.chainId)).map((b) => ({ id: b.id, name: b.name, chain: chains.get(b.chainId)!.slug, chainName: chains.get(b.chainId)!.name, city: b.citySlug, address: b.address, lat: b.lat!, lng: b.lng!, phone: b.phone, hours: b.hours })) };
  }
  const f = join(process.cwd(), "data", "osm-branches.json");
  if (existsSync(f)) {
    const j = JSON.parse(readFileSync(f, "utf8")) as { fetchedAt: string; branches: { osmId: string; name: string; chain: string; chainName: string; city: string; address: string | null; lat: number; lng: number; phone: string | null; hours: string | null }[] };
    return { source: "osm", fetchedAt: j.fetchedAt, points: j.branches.map((b) => ({ id: b.osmId, name: b.name, chain: b.chain, chainName: b.chainName, city: b.city, address: b.address, lat: b.lat, lng: b.lng, phone: b.phone, hours: b.hours })) };
  }
  const chains = new Map(ds.chains.map((c) => [c.id, c]));
  return { source: "demo", points: ds.branches.filter((b) => b.lat != null && b.lng != null).map((b) => ({ id: b.id, name: b.name, chain: chains.get(b.chainId)!.slug, chainName: chains.get(b.chainId)!.name, city: b.citySlug, address: b.address, lat: b.lat!, lng: b.lng!, phone: b.phone, hours: b.hours })) };
}
