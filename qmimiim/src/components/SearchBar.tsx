"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SearchBar({ initial = "", large = false, autoFocus = false }: { initial?: string; large?: boolean; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  return (
    <form
      role="search"
      onSubmit={(e) => { e.preventDefault(); router.push(`/produktet${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`); }}
      className={`flex w-full items-center gap-2 rounded-2xl border border-slate-200 bg-white shadow-card transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100 ${large ? "p-2 pl-4" : "p-1 pl-3"}`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input
        value={q} onChange={(e) => setQ(e.target.value)} autoFocus={autoFocus}
        placeholder="Kërko produktin që dëshiron..." aria-label="Kërko produktin"
        className={`min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400 ${large ? "py-2.5 text-base sm:text-lg" : "py-2 text-sm"}`}
      />
      <button type="submit" className="btn-primary shrink-0">Kërko</button>
    </form>
  );
}
