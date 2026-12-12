"use client";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.classList.contains("dark")); }, []);
  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("qi_theme", next ? "dark" : "light"); } catch { /* */ }
  }
  return (
    <button onClick={toggle} aria-label={dark ? "Kalo në pamjen e çelët" : "Kalo në pamjen e errët"} aria-pressed={dark} className="rounded-xl border border-slate-200 bg-white p-2.5 text-base transition hover:bg-slate-50">
      <span aria-hidden>{dark ? "☀️" : "🌙"}</span>
    </button>
  );
}
