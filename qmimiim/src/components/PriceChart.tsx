import { eur } from "@/lib/format";

/** Grafik SVG i thjeshtë pa varësi: çmimi më i ulët ditor (vija) dhe mesatarja (pika). */
export function PriceChart({ points }: { points: { date: string; min: number; avg: number }[] }) {
  if (points.length < 2) return <p className="text-sm text-slate-500">Nuk ka ende histori të mjaftueshme çmimesh.</p>;
  const W = 640, H = 220, P = { l: 48, r: 16, t: 16, b: 28 };
  const vals = points.flatMap((p) => [p.min, p.avg]);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo || hi * 0.1) * 0.15;
  const y0 = Math.max(0, lo - pad), y1 = hi + pad;
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / (points.length - 1);
  const y = (v: number) => P.t + ((y1 - v) * (H - P.t - P.b)) / (y1 - y0);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.min).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1)},${H - P.b} L${x(0)},${H - P.b} Z`;
  const ticks = [y0, (y0 + y1) / 2, y1];
  const fmt = (d: string) => new Date(d).toLocaleDateString("sq-AL", { day: "2-digit", month: "short" });
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Historiku i çmimit më të ulët">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeDasharray="3 4" />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#64748b">{eur(t)}</text>
          </g>
        ))}
        <path d={area} fill="#16a34a" opacity="0.08" />
        <path d={line} fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle key={p.date} cx={x(i)} cy={y(p.min)} r="3.5" fill="#fff" stroke="#16a34a" strokeWidth="2">
            <title>{`${fmt(p.date)}: ${eur(p.min)} (mesatarja ${eur(p.avg)})`}</title>
          </circle>
        ))}
        <text x={P.l} y={H - 8} fontSize="11" fill="#64748b">{fmt(points[0].date)}</text>
        <text x={W - P.r} y={H - 8} textAnchor="end" fontSize="11" fill="#64748b">{fmt(points[points.length - 1].date)}</text>
      </svg>
      <figcaption className="mt-1 text-xs text-slate-500">Çmimi më i ulët në qytet për secilën datë të regjistruar.</figcaption>
    </figure>
  );
}
