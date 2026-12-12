import type { Chain } from "@/lib/types";

/** Monogram i markës (jo logo zyrtare). Nëse admini ngarkon logo (logoUrl), shfaqet ajo. */
export function ChainLogo({ chain, size = 48 }: { chain: Pick<Chain, "name" | "color" | "logoUrl">; size?: number }) {
  const initials = chain.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  if (chain.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={chain.logoUrl} alt={chain.name} width={size} height={size} className="shrink-0 rounded-2xl bg-white object-contain" style={{ width: size, height: size }} />;
  }
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-2xl font-extrabold text-white shadow-sm"
      style={{ width: size, height: size, background: `linear-gradient(135deg, ${chain.color}, ${chain.color}cc)`, fontSize: size * 0.38 }}>
      {initials}
    </span>
  );
}
