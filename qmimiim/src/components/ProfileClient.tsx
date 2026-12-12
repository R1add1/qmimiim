"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createBrowser } from "@/lib/supabase/browser";
import { dateSq } from "@/lib/format";

type Props = {
  userId: string;
  profile: { fullName: string; notifyEmail: boolean; notifyPush: boolean };
  favorites: { id: string; productId: string; name: string; brand: string }[];
  markets: { id: string; slug: string; name: string }[];
  alerts: { id: string; productId: string; name: string; city: string }[];
  notifications: { id: string; title: string; body: string; read: boolean; createdAt: string; productId: string | null }[];
};

export function ProfileClient(props: Props) {
  const router = useRouter();
  const [name, setName] = useState(props.profile.fullName);
  const [email, setEmail] = useState(props.profile.notifyEmail);
  const [push, setPush] = useState(props.profile.notifyPush);
  const [msg, setMsg] = useState<string | null>(null);
  const sb = createBrowser();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await sb.from("user_profiles").update({ full_name: name.trim() || null, notify_email: email, notify_push: push }).eq("id", props.userId);
    setMsg(error ? `Gabim: ${error.message}` : "✓ U ruajt.");
  }
  async function del(table: "favorites" | "price_alerts" | "notifications", id: string) {
    await sb.from(table).delete().eq("id", id); router.refresh();
  }
  async function markRead() {
    await sb.from("notifications").update({ read: true }).eq("user_id", props.userId).eq("read", false); router.refresh();
  }
  async function logout() { await sb.auth.signOut(); router.push("/"); router.refresh(); }

  const unread = props.notifications.filter((n) => !n.read).length;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card p-5">
        <h2 className="font-bold">Të dhënat dhe njoftimet</h2>
        <form onSubmit={save} className="mt-3 space-y-3">
          <div><label className="label" htmlFor="fn">Emri</label><input id="fn" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="input" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} className="accent-brand-600" /> Njoftime me email kur ulet çmimi</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={push} onChange={(e) => setPush(e.target.checked)} className="accent-brand-600" /> Njoftime push (kur të lansohet aplikacioni mobil)</label>
          <div className="flex gap-2"><button className="btn-primary">Ruaj</button><button type="button" onClick={logout} className="btn-ghost">Dil</button></div>
          {msg && <p role="status" className="text-sm text-slate-600">{msg}</p>}
        </form>
        <p className="mt-3 text-xs text-slate-500">Komuna ndryshohet nga zgjedhësi i lokacionit në krye të faqes.</p>
      </section>

      <section className="card p-5">
        <div className="flex items-center justify-between"><h2 className="font-bold">Njoftimet {unread > 0 && <span className="chip ml-1 bg-rose-600 text-white">{unread}</span>}</h2>{unread > 0 && <button onClick={markRead} className="text-xs font-semibold text-brand-700 hover:underline">Shëno si të lexuara</button>}</div>
        {props.notifications.length === 0 ? <p className="mt-3 text-sm text-slate-500">Asnjë njoftim. Vendos një alarm çmimi te faqja e produktit.</p> : (
          <ul className="mt-3 max-h-72 divide-y divide-slate-100 overflow-y-auto">
            {props.notifications.map((n) => (
              <li key={n.id} className={`flex gap-2 py-2.5 ${n.read ? "opacity-60" : ""}`}>
                <div className="min-w-0 flex-1 text-sm"><p className="font-semibold">{n.title}</p><p className="text-slate-600">{n.body}</p><p className="text-xs text-slate-400">{dateSq(n.createdAt)}{n.productId && <> · <Link href={`/produktet/${n.productId}`} className="text-brand-700 hover:underline">Shiko</Link></>}</p></div>
                <button aria-label="Fshi" onClick={() => del("notifications", n.id)} className="text-slate-400 hover:text-rose-600">✕</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5">
        <h2 className="font-bold">Produktet e preferuara</h2>
        {props.favorites.length === 0 ? <p className="mt-3 text-sm text-slate-500">Nuk ke produkte të preferuara ende.</p> : (
          <ul className="mt-3 divide-y divide-slate-100">{props.favorites.map((f) => (
            <li key={f.id} className="flex items-center justify-between py-2 text-sm"><Link href={`/produktet/${f.productId}`} className="hover:text-brand-700">{f.name} <span className="text-xs text-slate-500">{f.brand}</span></Link><button aria-label="Hiq" onClick={() => del("favorites", f.id)} className="text-slate-400 hover:text-rose-600">✕</button></li>))}</ul>
        )}
        {props.markets.length > 0 && <><h3 className="mt-4 text-sm font-bold">Marketet e preferuara</h3><ul className="mt-1 text-sm">{props.markets.map((m) => <li key={m.id} className="flex justify-between py-1"><Link href={`/marketet/${m.slug}`} className="hover:text-brand-700">{m.name}</Link><button aria-label="Hiq" onClick={() => del("favorites", m.id)} className="text-slate-400 hover:text-rose-600">✕</button></li>)}</ul></>}
      </section>

      <section className="card p-5">
        <h2 className="font-bold">Alarmet e çmimit</h2>
        {props.alerts.length === 0 ? <p className="mt-3 text-sm text-slate-500">Asnjë alarm aktiv.</p> : (
          <ul className="mt-3 divide-y divide-slate-100">{props.alerts.map((a) => (
            <li key={a.id} className="flex items-center justify-between py-2 text-sm"><Link href={`/produktet/${a.productId}`} className="hover:text-brand-700">🔔 {a.name} <span className="text-xs text-slate-500">· {a.city}</span></Link><button aria-label="Hiq" onClick={() => del("price_alerts", a.id)} className="text-slate-400 hover:text-rose-600">✕</button></li>))}</ul>
        )}
        <p className="mt-3 text-xs text-slate-500">Njoftimet krijohen automatikisht nga baza e të dhënave kur çmimi ulet. Dërgimi me email/push lidhet më vonë me një worker.</p>
      </section>
    </div>
  );
}
