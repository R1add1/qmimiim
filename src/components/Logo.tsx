export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#16a34a" />
      {/* etiketë çmimi */}
      <path d="M11 13.5A2.5 2.5 0 0 1 13.5 11h7.2c.66 0 1.3.26 1.77.73l7.8 7.8a2.5 2.5 0 0 1 0 3.54l-6.67 6.67a2.5 2.5 0 0 1-3.54 0l-7.8-7.8A2.5 2.5 0 0 1 11 20.2v-6.7Z" fill="#fff" />
      <circle cx="16" cy="16" r="1.8" fill="#16a34a" />
      {/* shigjetë poshtë = çmim më i ulët */}
      <path d="M19 19.5v5.2m0 0-2.2-2.2m2.2 2.2 2.2-2.2" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className="text-xl font-extrabold tracking-tight text-slate-900">
        Qmimi<span className="text-brand-600">Im</span>
      </span>
    </span>
  );
}
