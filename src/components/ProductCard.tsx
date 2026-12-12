import Link from "next/link";
import type { ProductView } from "@/lib/types";
import { eur } from "@/lib/format";
import { AddToListButton, FavoriteButton } from "./ProductActions";

export function ProductImage({ view, size = "md" }: { view: ProductView; size?: "md" | "lg" }) {
  const dim = size === "lg" ? "h-56 text-8xl" : "h-36 text-6xl";
  if (view.product.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={view.product.imageUrl} alt={view.product.name} loading="lazy" className={`${dim.split(" ")[0]} w-full object-contain`} />;
  }
  return (
    <div className={`${dim} flex w-full items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-slate-50`} role="img" aria-label={view.product.name}>
      {view.category?.icon ?? "🛒"}
    </div>
  );
}

export function ProductCard({ view, nationwide = false }: { view: ProductView; nationwide?: boolean }) {
  const { product: p, best, offers, maxDiscount } = view;
  return (
    <article className="card animate-fade-up group relative flex flex-col p-3 transition hover:-translate-y-0.5 hover:shadow-lift">
      <Link href={`/produktet/${p.id}${nationwide ? "?nacional=1" : ""}`} className="block">
        <div className="relative">
          <ProductImage view={view} />
          {maxDiscount > 0 && <span className="chip absolute left-2 top-2 bg-rose-600 text-white shadow">-{maxDiscount}%</span>}
        </div>
        <p className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-500">{p.brand}</p>
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-slate-900 group-hover:text-brand-700">{p.name}</h3>
        <p className="text-xs text-slate-500">{p.size}</p>
        {best ? (
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-slate-900">{eur(best.price)}</span>
              {best.originalPrice && <span className="text-sm text-slate-400 line-through">{eur(best.originalPrice)}</span>}
              {best.originalPrice && best.originalPrice > best.price && <span className="text-xs font-bold text-emerald-600" title="Çmimi ka rënë">↓</span>}
            </div>
            <p className="truncate text-xs text-slate-600">
              Më lirë në <span className="font-semibold" style={{ color: best.chain.color }}>{best.chain.name}</span>
              {nationwide ? ` · ${cityName(best.branch.citySlug)}` : ""}
            </p>
            <p className="text-xs text-slate-400">{offers.length} {offers.length === 1 ? "degë" : "degë"} · krahaso</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">Nuk gjendet në këtë qytet</p>
        )}
      </Link>
      <div className="absolute right-3 top-3"><FavoriteButton productId={p.id} compact /></div>
      <div className="mt-3"><AddToListButton productId={p.id} compact /></div>
    </article>
  );
}

import { cityBySlug } from "@/lib/cities";
const cityName = (s: string) => cityBySlug(s)?.name ?? s;
