"use client";
import Link from "next/link";
import { useState } from "react";

const LINKS = [
  { href: "/", label: "Homepage" }, { href: "/produktet", label: "Produktet" }, { href: "/marketet", label: "Marketet" },
  { href: "/ofertat", label: "Ofertat" }, { href: "/harta", label: "Harta" }, { href: "/krahaso", label: "Krahaso çmimet" }, { href: "/lista", label: "Lista ime" },
];

export function MobileNav({ loggedIn }: { loggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menuja" className="rounded-xl border border-slate-200 p-2.5">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <div className="animate-fade-up absolute inset-x-0 top-16 border-b border-slate-100 bg-white p-4 shadow-lift">
          <nav className="grid gap-1" aria-label="Navigimi mobil">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-base font-medium hover:bg-brand-50">{l.label}</Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
              {loggedIn ? (
                <Link href="/profili" onClick={() => setOpen(false)} className="btn-ghost col-span-2">Profili</Link>
              ) : (
                <>
                  <Link href="/login" onClick={() => setOpen(false)} className="btn-ghost">Hyr</Link>
                  <Link href="/register" onClick={() => setOpen(false)} className="btn-primary">Regjistrohu</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
