import type { Metadata } from "next";
import { getDataset, getSelectedCity } from "@/lib/data";
import { cityBySlug } from "@/lib/cities";
import { CATEGORIES } from "@/lib/demo-data";
import { ListManager } from "@/components/ListManager";

export const metadata: Metadata = { title: "Lista ime e blerjes" };
export const dynamic = "force-dynamic";

export default async function ListPage() {
  const [ds, city] = await Promise.all([getDataset(), getSelectedCity()]);
  const catalog = ds.products.filter((p) => p.active).map((p) => ({
    id: p.id, name: p.name, brand: p.brand, size: p.size, icon: CATEGORIES.find((c) => c.slug === p.categorySlug)?.icon ?? "🛒",
  }));
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Lista ime e blerjes</h1>
      <p className="mt-1 text-sm text-slate-500">Shto produkte dhe shiko ku del më lirë e gjithë shporta në {cityBySlug(city)?.name}.</p>
      <ListManager catalog={catalog} cityName={cityBySlug(city)?.name ?? ""} />
    </div>
  );
}
