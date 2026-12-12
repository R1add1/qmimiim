import { NextResponse } from "next/server";
import { getDataset, getSelectedCity } from "@/lib/data";
import { searchProducts } from "@/lib/compare";

// GET /api/suggest?q=qum  -> kërkim i shpejtë (maks. 6) në qytetin e zgjedhur.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 60) ?? "";
  if (q.length < 2) return NextResponse.json({ items: [] });
  const [ds, city] = await Promise.all([getDataset(), getSelectedCity()]);
  const items = searchProducts(ds, { q, city }).slice(0, 6).map((v) => ({
    id: v.product.id, name: v.product.name, brand: v.product.brand, size: v.product.size, icon: v.category?.icon ?? "🛒", price: v.best?.price ?? null,
  }));
  return NextResponse.json({ items });
}
