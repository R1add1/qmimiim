import Link from "next/link";
import type { Offer } from "@/lib/types";
import { dateSq, daysAgo } from "@/lib/format";

export function DemoBanner({ isDemo }: { isDemo: boolean }) {
  if (!isDemo) return null;
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 sm:text-sm">
      <strong>DEMO:</strong> çmimet, degët dhe adresat janë <strong>të dhëna shembull fiktive</strong>, jo çmime reale të marketeve.
    </div>
  );
}

export function FreshnessBadge({ offer }: { offer: Pick<Offer, "updatedAt" | "stale" | "verified"> }) {
  const age = daysAgo(offer.updatedAt);
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
      Çmimi i përditësuar më: {dateSq(offer.updatedAt)}
      {offer.verified === "demo" && <span className="chip bg-amber-100 text-amber-800">DEMO</span>}
      {offer.verified === "unverified" && <span className="chip bg-slate-100 text-slate-600">I pa-verifikuar</span>}
      {offer.verified === "verified" && <span className="chip bg-brand-100 text-brand-700">✓ Verifikuar</span>}
      {age > 14 && <span className="chip bg-orange-100 text-orange-700">I vjetër ({age} ditë)</span>}
    </span>
  );
}

export function Empty({ title, hint, href, cta }: { title: string; hint?: string; href?: string; cta?: string }) {
  return (
    <div className="card mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 text-5xl" aria-hidden>🛒</div>
      <h3 className="text-lg font-bold">{title}</h3>
      {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
      {href && <Link href={href} className="btn-primary mt-5">{cta ?? "Kthehu"}</Link>}
    </div>
  );
}

export function SectionHead({ title, href, sub }: { title: string; href?: string; sub?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="section-title">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
      </div>
      {href && <Link href={href} className="shrink-0 text-sm font-semibold text-brand-700 hover:underline">Shiko të gjitha →</Link>}
    </div>
  );
}
