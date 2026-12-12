import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { ENTITIES } from "@/lib/admin-config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { sb } = await requireAdmin();
  const tabs = [{ href: "/admin", label: "Pasqyra" }, ...ENTITIES.map((e) => ({ href: `/admin/${e.slug}`, label: e.title })), { href: "/admin/import", label: "Import CSV/Excel" }, { href: "/admin/users", label: "Përdoruesit" }];
  return (
    <div>
      <div className="mb-6 flex items-center gap-3"><h1 className="text-2xl font-extrabold tracking-tight">Paneli i administrimit</h1><span className="chip bg-slate-900 text-white">ADMIN</span></div>
      {!sb && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Modaliteti DEMO: paneli është vetëm-lexim. Konfiguro Supabase (shih README) për CRUD, import dhe menaxhim përdoruesish.</p>}
      <nav className="mb-6 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none]" aria-label="Admin">
        {tabs.map((t) => <Link key={t.href} href={t.href} className="shrink-0 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-700">{t.label}</Link>)}
      </nav>
      {children}
    </div>
  );
}
