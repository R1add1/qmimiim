import { CATEGORIES } from "./demo-data.ts";
import type {
  BasketItem, BasketResult, BasketRow, Branch, Dataset, Offer, Product, ProductView,
} from "./types.ts";

export const STALE_DAYS = 14;
const DAY = 86_400_000;

export const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ë/g, "e").replace(/ç/g, "c").trim();

export type Filters = {
  q?: string;
  city?: string | null; // null = krahasim kombëtar (vetëm kur zgjidhet shprehimisht)
  neighborhood?: string;
  category?: string;
  chain?: string; // slug i zinxhirit
  branchId?: string;
  min?: number;
  max?: number;
  onlyDiscount?: boolean;
  includeUnavailable?: boolean;
  sort?: "cheap" | "expensive" | "discount" | "name";
};

/** Ofertat efektive për një produkt: çmimi aktual + promocionet aktive, vetëm për degët aktive në qytet. */
export function offersFor(ds: Dataset, productId: string, f: Pick<Filters, "city" | "neighborhood" | "chain" | "branchId"> = {}, now = Date.now()): Offer[] {
  const out: Offer[] = [];
  for (const rec of ds.prices) {
    if (rec.productId !== productId) continue;
    const branch = ds.branches.find((b) => b.id === rec.branchId);
    if (!branch || !branch.active) continue;
    if (f.city && branch.citySlug !== f.city) continue; // KURRË mos përzier qytete
    if (f.neighborhood && branch.neighborhood !== f.neighborhood) continue;
    if (f.branchId && branch.id !== f.branchId) continue;
    const chain = ds.chains.find((c) => c.id === branch.chainId);
    if (!chain) continue;
    if (f.chain && chain.slug !== f.chain) continue;

    const promo = ds.promotions.find(
      (p) => p.productId === rec.productId && p.branchId === rec.branchId && p.active &&
        Date.parse(p.startsAt) <= now && Date.parse(p.endsAt) >= now,
    );
    let price = rec.price;
    let original: number | null = rec.previousPrice && rec.previousPrice > rec.price ? rec.previousPrice : null;
    let promoEndsAt: string | null = null;
    let promoStartsAt: string | null = null;
    if (promo && promo.promoPrice <= rec.price) {
      price = promo.promoPrice;
      original = promo.originalPrice;
      promoEndsAt = promo.endsAt;
      promoStartsAt = promo.startsAt;
    }
    const discountPct = original && original > price ? Math.round((1 - price / original) * 100) : 0;
    const ageDays = (now - Date.parse(rec.updatedAt)) / DAY;
    out.push({
      productId, branch, chain, price, originalPrice: original, discountPct, promoStartsAt, promoEndsAt,
      updatedAt: rec.updatedAt, source: rec.source, verified: rec.verified,
      stale: ageDays > STALE_DAYS || rec.verified === "unverified",
    });
  }
  return out.sort((a, b) => a.price - b.price || a.branch.name.localeCompare(b.branch.name));
}

export function viewProduct(ds: Dataset, p: Product, f: Filters = {}, now = Date.now()): ProductView {
  const offers = offersFor(ds, p.id, f, now);
  return {
    product: p,
    category: CATEGORIES.find((c) => c.slug === p.categorySlug),
    offers,
    best: offers[0] ?? null,
    maxDiscount: offers.reduce((m, o) => Math.max(m, o.discountPct), 0),
  };
}

export function searchProducts(ds: Dataset, f: Filters = {}, now = Date.now()): ProductView[] {
  const q = f.q ? norm(f.q) : "";
  const out: ProductView[] = [];
  for (const p of ds.products) {
    if (!p.active) continue;
    if (f.category && p.categorySlug !== f.category) continue;
    if (q) {
      const cat = CATEGORIES.find((c) => c.slug === p.categorySlug)?.name ?? "";
      const hay = norm(`${p.name} ${p.brand} ${cat}`);
      const isBarcode = /^\d{6,}$/.test(q);
      if (isBarcode ? !(p.barcode ?? "").includes(q) : !q.split(/\s+/).every((t) => hay.includes(t))) continue;
    }
    const v = viewProduct(ds, p, f, now);
    if (!f.includeUnavailable && v.offers.length === 0) continue;
    if (f.min != null && (!v.best || v.best.price < f.min)) continue;
    if (f.max != null && (!v.best || v.best.price > f.max)) continue;
    if (f.onlyDiscount && v.maxDiscount === 0) continue;
    out.push(v);
  }
  const bp = (v: ProductView) => v.best?.price ?? Infinity;
  switch (f.sort ?? "cheap") {
    case "expensive": out.sort((a, b) => (b.best?.price ?? -1) - (a.best?.price ?? -1)); break;
    case "discount": out.sort((a, b) => b.maxDiscount - a.maxDiscount); break;
    case "name": out.sort((a, b) => a.product.name.localeCompare(b.product.name)); break;
    default: out.sort((a, b) => bp(a) - bp(b));
  }
  return out;
}

export type PromoOffer = Offer & { product: Product };

/** Të gjitha promocionet aktive (me data) në qytet, me filtra. */
export function activePromotions(ds: Dataset, f: Pick<Filters, "city" | "chain" | "category"> = {}, now = Date.now()): PromoOffer[] {
  const out: PromoOffer[] = [];
  for (const p of ds.products) {
    if (!p.active || (f.category && p.categorySlug !== f.category)) continue;
    for (const o of offersFor(ds, p.id, f, now)) {
      if (o.promoEndsAt) out.push({ ...o, product: p });
    }
  }
  return out;
}

/** Llogaritja e shportës për çdo degë të qytetit. Produktet që mungojnë NUK llogariten si 0. */
export function calcBasket(ds: Dataset, items: BasketItem[], city: string | null, now = Date.now()): BasketResult {
  const clean = items.filter((i) => i.qty > 0);
  const branches: Branch[] = ds.branches.filter((b) => b.active && (!city || b.citySlug === city));
  const rows: BasketRow[] = [];
  for (const branch of branches) {
    const chain = ds.chains.find((c) => c.id === branch.chainId);
    if (!chain) continue;
    let total = 0;
    const missing: BasketRow["missing"] = [];
    const lines: BasketRow["lines"] = [];
    for (const it of clean) {
      const product = ds.products.find((p) => p.id === it.productId);
      if (!product) continue;
      const offer = offersFor(ds, it.productId, { branchId: branch.id }, now)[0];
      if (!offer) { missing.push({ productId: product.id, name: product.name }); continue; }
      const sum = Math.round(offer.price * it.qty * 100) / 100;
      total += sum;
      lines.push({ productId: product.id, name: product.name, qty: it.qty, unit: offer.price, sum });
    }
    if (lines.length === 0) continue; // dega nuk ka asnjë produkt nga lista
    rows.push({ branch, chain, total: Math.round(total * 100) / 100, missing, complete: missing.length === 0, lines });
  }
  const complete = rows.filter((r) => r.complete).sort((a, b) => a.total - b.total);
  const incomplete = rows.filter((r) => !r.complete).sort((a, b) => a.missing.length - b.missing.length || a.total - b.total);
  const r2 = (n: number) => Math.round(n * 100) / 100;

  // Rruga më e lirë: çdo produkt blihet aty ku është më lirë (mund të kërkojë disa markete).
  let split: BasketResult["split"] = null;
  if (complete.length > 0 && clean.length > 0) {
    const lines: NonNullable<BasketResult["split"]>["lines"] = [];
    let ok = true;
    for (const it of clean) {
      const product = ds.products.find((p) => p.id === it.productId);
      const best = product && offersFor(ds, it.productId, { city }, now)[0];
      if (!product || !best) { ok = false; break; }
      lines.push({ productId: product.id, name: product.name, qty: it.qty, unit: best.price, sum: r2(best.price * it.qty), chainName: best.chain.name, branchName: best.branch.name });
    }
    if (ok) {
      const total = r2(lines.reduce((a, l) => a + l.sum, 0));
      const stores = new Set(lines.map((l) => l.branchName)).size;
      const saving = r2(complete[0].total - total);
      if (stores >= 2 && saving >= 0.01) split = { total, lines, stores, saving };
    }
  }
  return {
    split, complete, incomplete,
    cheapest: complete[0] ?? null,
    savingVsSecond: complete.length > 1 ? r2(complete[1].total - complete[0].total) : null,
    savingVsMostExpensive: complete.length > 1 ? r2(complete[complete.length - 1].total - complete[0].total) : null,
  };
}

export function priceHistory(ds: Dataset, productId: string, city: string | null) {
  const ids = new Set(ds.branches.filter((b) => !city || b.citySlug === city).map((b) => b.id));
  const byDay = new Map<string, number[]>();
  for (const h of ds.history) {
    if (h.productId !== productId || !ids.has(h.branchId)) continue;
    const d = h.recordedAt.slice(0, 10);
    byDay.set(d, [...(byDay.get(d) ?? []), h.price]);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, min: Math.min(...v), avg: v.reduce((a, b) => a + b, 0) / v.length }));
}
