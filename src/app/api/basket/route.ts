import { NextResponse } from "next/server";
import { getDataset, getSelectedCity } from "@/lib/data";
import { calcBasket } from "@/lib/compare";
import { cityBySlug } from "@/lib/cities";

// API i hapur për web dhe aplikacionin e ardhshëm mobil (React Native / Expo).
// POST { items: [{productId, qty}], city?: slug | "all" }
export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "JSON i pavlefshëm" }, { status: 400 }); }
  const b = body as { items?: unknown; city?: unknown };
  if (!Array.isArray(b.items) || b.items.length > 100) return NextResponse.json({ error: "Lista duhet të ketë 1–100 produkte" }, { status: 400 });
  const items = [];
  for (const it of b.items) {
    const o = it as { productId?: unknown; qty?: unknown };
    if (typeof o.productId !== "string" || o.productId.length > 64) return NextResponse.json({ error: "productId i pavlefshëm" }, { status: 400 });
    const qty = Number(o.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) return NextResponse.json({ error: "Sasia duhet të jetë 1–99" }, { status: 400 });
    items.push({ productId: o.productId, qty });
  }
  const city = b.city === "all" ? null : (cityBySlug(typeof b.city === "string" ? b.city : undefined)?.slug ?? (await getSelectedCity()));
  const ds = await getDataset();
  const result = calcBasket(ds, items, city);
  return NextResponse.json({ city, isDemo: ds.isDemo, ...result });
}
