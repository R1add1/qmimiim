import "server-only";
import { cookies } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { CITY_COOKIE, DEFAULT_CITY, cityBySlug } from "./cities";
import { buildDemoDataset } from "./demo-data";
import { supabaseConfigured, SUPABASE_ANON, SUPABASE_URL } from "./supabase/env";
import type { Dataset } from "./types";

/** Qyteti i zgjedhur (cookie). */
export async function getSelectedCity(): Promise<string> {
  const c = (await cookies()).get(CITY_COOKIE)?.value;
  return cityBySlug(c)?.slug ?? DEFAULT_CITY;
}

let cache: { at: number; ds: Dataset } | null = null;
const TTL = 60_000;

async function fetchAll<T>(table: string, select: string, sb: SupabaseClient): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select(select).range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

async function loadSupabase(): Promise<Dataset> {
  const sb = createClient(SUPABASE_URL!, SUPABASE_ANON!, { auth: { persistSession: false } });
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const [chains, branches, products, prices, promos, history] = await Promise.all([
    fetchAll<any>("supermarkets", "id,slug,name,description,logo_url,brand_color,active", sb),
    fetchAll<any>("supermarket_branches", "id,supermarket_id,name,address,latitude,longitude,phone,opening_hours,active,cities(slug),neighborhoods(name)", sb),
    fetchAll<any>("products", "id,name,brand,barcode,description,size_value,unit,image_url,active,created_at,product_categories(slug)", sb),
    fetchAll<any>("product_prices", "product_id,branch_id,price,previous_price,updated_at,source,verification_status", sb),
    fetchAll<any>("promotions", "id,product_id,branch_id,original_price,promo_price,starts_at,ends_at,active", sb),
    fetchAll<any>("price_history", "product_id,branch_id,price,recorded_at", sb),
  ]);
  const activeChains = new Set(chains.filter((c) => c.active).map((c) => c.id));
  return {
    isDemo: false,
    chains: chains.filter((c) => c.active).map((c) => ({
      id: c.id, slug: c.slug, name: c.name, description: c.description, color: c.brand_color, logoUrl: c.logo_url,
    })),
    branches: branches.filter((b) => activeChains.has(b.supermarket_id)).map((b) => ({
      id: b.id, chainId: b.supermarket_id, name: b.name, citySlug: b.cities?.slug ?? "", neighborhood: b.neighborhoods?.name ?? null,
      address: b.address, lat: b.latitude, lng: b.longitude, phone: b.phone, hours: b.opening_hours, active: b.active,
    })),
    products: products.map((p) => ({
      id: p.id, name: p.name, brand: p.brand, barcode: p.barcode, categorySlug: p.product_categories?.slug ?? "tjera",
      description: p.description, size: p.size_value ? `${Number(p.size_value)} ${p.unit}` : p.unit, imageUrl: p.image_url, createdAt: p.created_at, active: p.active,
    })),
    prices: prices.map((r) => ({
      productId: r.product_id, branchId: r.branch_id, price: Number(r.price), previousPrice: r.previous_price != null ? Number(r.previous_price) : null,
      currency: "EUR" as const, updatedAt: r.updated_at, source: r.source, verified: r.verification_status,
    })),
    promotions: promos.map((r) => ({
      id: r.id, productId: r.product_id, branchId: r.branch_id, originalPrice: Number(r.original_price), promoPrice: Number(r.promo_price),
      startsAt: r.starts_at, endsAt: r.ends_at, active: r.active,
    })),
    history: history.map((r) => ({ productId: r.product_id, branchId: r.branch_id, price: Number(r.price), recordedAt: r.recorded_at })),
  };
}

/** Dataseti aktual: Supabase kur është konfiguruar, përndryshe DEMO (fiktiv, i shënuar qartë). */
export async function getDataset(): Promise<Dataset> {
  if (cache && Date.now() - cache.at < TTL) return cache.ds;
  const ds = supabaseConfigured ? await loadSupabase() : buildDemoDataset();
  cache = { at: Date.now(), ds };
  return ds;
}

export function invalidateDatasetCache() { cache = null; }
