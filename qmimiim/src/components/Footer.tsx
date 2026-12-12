import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-100 bg-slate-50">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-slate-600">Krahaso çmimet e supermarketeve në qytetin tënd dhe gjej shportën më të lirë.</p>
        </div>
        <nav className="grid gap-2 text-sm" aria-label="Lidhje">
          <Link href="/produktet" className="hover:text-brand-700">Produktet</Link>
          <Link href="/marketet" className="hover:text-brand-700">Marketet</Link>
          <Link href="/ofertat" className="hover:text-brand-700">Ofertat</Link>
          <Link href="/lista" className="hover:text-brand-700">Lista ime</Link>
        </nav>
        <p className="text-xs leading-relaxed text-slate-500">
          Çmimet përditësohen vetëm nga burime të autorizuara (administrator, importe CSV/Excel, API ose feed zyrtar). Çdo çmim tregon datën e përditësimit dhe statusin e verifikimit. Të dhënat shembull janë gjithmonë të shënuara si DEMO.
        </p>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">© {new Date().getFullYear()} QmimiIm · Çmimet në EUR (€)</div>
    </footer>
  );
}
