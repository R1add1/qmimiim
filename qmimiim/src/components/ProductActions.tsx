"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { addToActiveList, readFavs, writeFavs } from "@/lib/lists-client";
import { createBrowser } from "@/lib/supabase/browser";

const sbOn = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export function AddToListButton({ productId, compact = false }: { productId: string; compact?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => { addToActiveList(productId); setDone(true); setTimeout(() => setDone(false), 1600); }}
      className={compact ? "btn-ghost !px-3 !py-2 w-full" : "btn-primary"}
      aria-live="polite"
    >
      {done ? "✓ U shtua" : "+ Në listë"}
    </button>
  );
}

export function FavoriteButton({ productId, compact = false }: { productId: string; compact?: boolean }) {
  const [fav, setFav] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (sbOn) {
        const sb = createBrowser();
        const { data } = await sb.auth.getUser();
        if (data.user) {
          const { data: row } = await sb.from("favorites").select("id").eq("user_id", data.user.id).eq("product_id", productId).maybeSingle();
          if (alive) { setUserId(data.user.id); setFav(Boolean(row)); }
          return;
        }
      }
      if (alive) setFav(readFavs().includes(productId));
    })();
    return () => { alive = false; };
  }, [productId]);

  async function toggle() {
    const next = !fav;
    setFav(next);
    if (userId) {
      const sb = createBrowser();
      if (next) await sb.from("favorites").insert({ user_id: userId, product_id: productId });
      else await sb.from("favorites").delete().eq("user_id", userId).eq("product_id", productId);
    } else {
      const set = new Set(readFavs());
      if (next) set.add(productId); else set.delete(productId);
      writeFavs([...set]);
    }
  }

  return (
    <button type="button" onClick={toggle} aria-pressed={fav} aria-label={fav ? "Hiq nga të preferuarat" : "Shto te të preferuarat"}
      className={`${compact ? "rounded-full p-2" : "btn-ghost"} border border-slate-200 bg-white/90 transition hover:bg-rose-50`}>
      <span className={fav ? "text-rose-500" : "text-slate-400"}>{fav ? "♥" : "♡"}</span>
      {!compact && <span>{fav ? "Në të preferuara" : "Ruaj"}</span>}
    </button>
  );
}

/** Alarm çmimi: kërkon llogari (RLS). Pa llogari drejton te hyrja. */
export function PriceAlertButton({ productId, citySlug }: { productId: string; citySlug: string }) {
  const [state, setState] = useState<"loading" | "anon" | "off" | "on" | "nocfg">("loading");
  const [userId, setUserId] = useState<string | null>(null);
  const [cityId, setCityId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!sbOn) { setState("nocfg"); return; }
    (async () => {
      const sb = createBrowser();
      const { data } = await sb.auth.getUser();
      if (!data.user) { setState("anon"); return; }
      const { data: c } = await sb.from("cities").select("id").eq("slug", citySlug).maybeSingle();
      setUserId(data.user.id); setCityId(c?.id ?? null);
      if (!c) { setState("off"); return; }
      const { data: a } = await sb.from("price_alerts").select("id").eq("user_id", data.user.id).eq("product_id", productId).eq("city_id", c.id).maybeSingle();
      setState(a ? "on" : "off");
    })();
  }, [productId, citySlug]);

  if (state === "loading") return <span className="btn-ghost opacity-50">…</span>;
  if (state === "nocfg") return <span className="text-xs text-slate-500" title="Alarmet kërkojnë Supabase të konfiguruar">Alarmet: kërkojnë llogari (Supabase)</span>;
  if (state === "anon") return <Link href="/login" className="btn-ghost">🔔 Hyr për alarm çmimi</Link>;

  async function toggle() {
    setErr(null);
    const sb = createBrowser();
    if (!cityId || !userId) { setErr("Komuna nuk u gjet në bazën e të dhënave."); return; }
    if (state === "off") {
      const { error } = await sb.from("price_alerts").insert({ user_id: userId, product_id: productId, city_id: cityId });
      if (error) setErr(error.message); else setState("on");
    } else {
      const { error } = await sb.from("price_alerts").delete().eq("user_id", userId).eq("product_id", productId).eq("city_id", cityId);
      if (error) setErr(error.message); else setState("off");
    }
  }
  return (
    <div>
      <button type="button" onClick={toggle} className={state === "on" ? "btn-primary" : "btn-ghost"}>
        {state === "on" ? "🔔 Alarmi aktiv – çaktivizo" : "🔔 Më njofto kur ulet çmimi"}
      </button>
      {err && <p className="mt-1 text-xs text-rose-600">{err}</p>}
    </div>
  );
}
