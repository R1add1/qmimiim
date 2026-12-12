"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createBrowser } from "@/lib/supabase/browser";

type Mode = "login" | "register" | "forgot" | "reset";
const sbOn = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const TITLES: Record<Mode, string> = { login: "Hyr në llogari", register: "Krijo llogari", forgot: "Harrova fjalëkalimin", reset: "Fjalëkalim i ri" };

function mapError(m: string) {
  const s = m.toLowerCase();
  if (s.includes("invalid login")) return "Email ose fjalëkalim i gabuar.";
  if (s.includes("already registered")) return "Ky email është regjistruar tashmë.";
  if (s.includes("password") && s.includes("least")) return "Fjalëkalimi duhet të ketë të paktën 8 karaktere.";
  if (s.includes("rate limit")) return "Shumë tentativa. Provo përsëri pas pak.";
  if (s.includes("email not confirmed")) return "Konfirmo emailin përmes lidhjes që të dërguam.";
  return m;
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/profili";
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(params.get("error") === "link" ? "Lidhja është e pavlefshme ose ka skaduar." : null);
  const [ok, setOk] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null); setOk(null);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    const name = String(f.get("name") ?? "").trim();
    if ((mode === "register" || mode === "reset") && password.length < 8) return setErr("Fjalëkalimi duhet të ketë të paktën 8 karaktere.");
    if ((mode === "register" || mode === "reset") && password !== String(f.get("password2") ?? "")) return setErr("Fjalëkalimet nuk përputhen.");
    setBusy(true);
    const sb = createBrowser();
    const origin = window.location.origin;
    try {
      if (mode === "login") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push(safeNext); router.refresh();
      } else if (mode === "register") {
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: `${origin}/auth/callback?next=/profili` } });
        if (error) throw error;
        if (data.session) { router.push("/profili"); router.refresh(); }
        else setOk("Llogaria u krijua. Kontrollo emailin për ta konfirmuar dhe pastaj hyr.");
      } else if (mode === "forgot") {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/reset-password` });
        if (error) throw error;
        setOk("Nëse emaili ekziston, të dërguam një lidhje për ndryshimin e fjalëkalimit.");
      } else {
        const { error } = await sb.auth.updateUser({ password });
        if (error) throw error;
        setOk("Fjalëkalimi u ndryshua."); setTimeout(() => router.push("/profili"), 800);
      }
    } catch (x) { setErr(mapError((x as Error).message)); } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">{TITLES[mode]}</h1>
        {!sbOn && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Autentikimi kërkon Supabase. Vendos <code>NEXT_PUBLIC_SUPABASE_URL</code> dhe <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> te <code>.env.local</code> (shih README).</p>}
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          {mode === "register" && <div><label className="label" htmlFor="name">Emri</label><input id="name" name="name" autoComplete="name" required maxLength={80} className="input" /></div>}
          {mode !== "reset" && <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required className="input" /></div>}
          {mode !== "forgot" && <div><label className="label" htmlFor="password">{mode === "reset" ? "Fjalëkalimi i ri" : "Fjalëkalimi"}</label><input id="password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "login" ? 1 : 8} className="input" /></div>}
          {(mode === "register" || mode === "reset") && <div><label className="label" htmlFor="password2">Përsërit fjalëkalimin</label><input id="password2" name="password2" type="password" autoComplete="new-password" required minLength={8} className="input" /></div>}
          {err && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{err}</p>}
          {ok && <p role="status" className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800">{ok}</p>}
          <button disabled={busy || !sbOn} className="btn-primary w-full">{busy ? "Prit…" : TITLES[mode]}</button>
        </form>
        <div className="mt-5 space-y-1 text-center text-sm text-slate-600">
          {mode === "login" && <><p><Link href="/forgot-password" className="font-semibold text-brand-700 hover:underline">Harrova fjalëkalimin</Link></p><p>Nuk ke llogari? <Link href="/register" className="font-semibold text-brand-700 hover:underline">Regjistrohu</Link></p></>}
          {mode === "register" && <p>Ke llogari? <Link href="/login" className="font-semibold text-brand-700 hover:underline">Hyr</Link></p>}
          {mode === "forgot" && <p><Link href="/login" className="font-semibold text-brand-700 hover:underline">Kthehu te hyrja</Link></p>}
        </div>
      </div>
    </div>
  );
}
