import Link from "next/link";
import { Logo } from "./Logo";
import { CitySelector } from "./CitySelector";
import { MobileNav } from "./MobileNav";
import { ThemeToggle } from "./ThemeToggle";
import { getSelectedCity } from "@/lib/data";
import { supabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const NAV = [
  { href: "/", label: "Homepage" },
  { href: "/produktet", label: "Produktet" },
  { href: "/marketet", label: "Marketet" },
  { href: "/ofertat", label: "Ofertat" },
  { href: "/harta", label: "Harta" },
  { href: "/krahaso", label: "Krahaso çmimet" },
  { href: "/lista", label: "Lista ime" },
];

export async function Header() {
  const city = await getSelectedCity();
  let email: string | null = null;
  if (supabaseConfigured) {
    try { email = (await (await createClient()).auth.getUser()).data.user?.email ?? null; } catch { /* anonim */ }
  }
  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
        <Link href="/" aria-label="QmimiIm – ballina"><Logo /></Link>
        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Navigimi kryesor">
          {NAV.slice(1).map((n) => (
            <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-brand-50 hover:text-brand-700">{n.label}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <CitySelector current={city} supabase={supabaseConfigured} />
          <ThemeToggle />
          <div className="hidden items-center gap-2 sm:flex">
            {email ? (
              <Link href="/profili" className="btn-ghost">Profili</Link>
            ) : (
              <>
                <Link href="/login" className="btn-ghost">Hyr</Link>
                <Link href="/register" className="btn-primary">Regjistrohu</Link>
              </>
            )}
          </div>
          <MobileNav loggedIn={Boolean(email)} />
        </div>
      </div>
    </header>
  );
}
