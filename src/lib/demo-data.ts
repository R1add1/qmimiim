import { CITIES } from "./cities.ts";
import type { Branch, Category, Chain, Dataset, HistoryPoint, PriceRec, Product, Promo } from "./types";

/**
 * TË DHËNA DEMO – FIKTIVE.
 * Çmimet, degët dhe adresat këtu janë shembuj të gjeneruar për demonstrim.
 * Ato NUK janë çmime reale të asnjë marketi dhe nuk duhet shfaqur si të tilla.
 */

export const CATEGORIES: Category[] = [
  { slug: "pije", name: "Pije", icon: "🥤" },
  { slug: "ushqime", name: "Ushqime", icon: "🍝" },
  { slug: "qumesht", name: "Qumësht dhe produkte të qumështit", icon: "🥛" },
  { slug: "mish", name: "Mish dhe produkte të mishit", icon: "🥩" },
  { slug: "peme-perime", name: "Pemë dhe perime", icon: "🍎" },
  { slug: "embelsira", name: "Ëmbëlsira", icon: "🍫" },
  { slug: "higjiene", name: "Produkte higjienike", icon: "🧴" },
  { slug: "shtepi", name: "Produkte për shtëpi", icon: "🧽" },
  { slug: "bebe", name: "Produkte për bebe", icon: "🍼" },
  { slug: "ngrira", name: "Produkte të ngrira", icon: "🧊" },
  { slug: "tjera", name: "Produkte të tjera", icon: "🛒" },
];

export const DEMO_CHAINS: Chain[] = [
  { id: "c-viva", slug: "viva-fresh-store", name: "Viva Fresh Store", color: "#16a34a", description: "Zinxhir marketesh me produkte të freskëta dhe ofertë të gjerë ushqimore." },
  { id: "c-meridian", slug: "meridian-express", name: "Meridian Express", color: "#0ea5e9", description: "Markete me lokacione të përshtatshme për blerje të shpejta çdo ditë." },
  { id: "c-etc", slug: "etc", name: "ETC", color: "#f97316", description: "Zinxhir shitjeje me ofertë të gjerë produktesh për familjen." },
  { id: "c-interex", slug: "interex", name: "Interex", color: "#dc2626", description: "Markete me prani në shumë qytete të Kosovës." },
  { id: "c-spar", slug: "spar", name: "SPAR", color: "#15803d", description: "Markete të formatit modern me produkte ushqimore dhe shtëpiake." },
  { id: "c-albi", slug: "albi-market", name: "Albi Market", color: "#7c3aed", description: "Market i përqendruar në qendra tregtare dhe qendra qytetesh." },
];

const FACTOR: Record<string, number> = {
  "c-viva": 1.0, "c-meridian": 1.04, "c-etc": 0.96, "c-interex": 1.02, "c-spar": 1.06, "c-albi": 0.99,
};

// [qytet, zinxhir, lagjja]
const BRANCH_SPEC: [string, string, string | null][] = [
  ["prishtine", "c-viva", "Dardani"], ["prishtine", "c-viva", "Qendra"],
  ["prishtine", "c-meridian", "Ulpianë"], ["prishtine", "c-meridian", "Veternik"],
  ["prishtine", "c-etc", "Mati"], ["prishtine", "c-interex", "Qendra"],
  ["prishtine", "c-spar", "Bregu i Diellit"], ["prishtine", "c-albi", "Qendra"],
  ["prizren", "c-viva", null], ["prizren", "c-etc", null], ["prizren", "c-interex", null], ["prizren", "c-meridian", null],
  ["peje", "c-viva", null], ["peje", "c-interex", null], ["peje", "c-etc", null],
  ["gjakove", "c-viva", null], ["gjakove", "c-meridian", null], ["gjakove", "c-interex", null],
  ["ferizaj", "c-viva", null], ["ferizaj", "c-etc", null], ["ferizaj", "c-interex", null],
  ["gjilan", "c-viva", null], ["gjilan", "c-meridian", null], ["gjilan", "c-interex", null],
  ["mitrovice", "c-etc", null], ["mitrovice", "c-interex", null],
];

// [emri, marka, kategoria, madhësia, çmimi bazë €, barkodi]
const PRODUCT_SPEC: [string, string, string, string, number, string][] = [
  ["Coca-Cola 2L", "Coca-Cola", "pije", "2 L", 1.49, "5449000000996"],
  ["Fanta Portokall 2L", "Fanta", "pije", "2 L", 1.45, "5449000011527"],
  ["Ujë mineral Rugove 1.5L", "Rugove", "pije", "1.5 L", 0.45, "3850000000011"],
  ["Lëng portokalli 1L", "Fruktal", "pije", "1 L", 1.39, "3850000000028"],
  ["Birrë Peja 0.5L", "Peja", "pije", "0.5 L", 0.85, "3850000000035"],
  ["Kafe Turke 200g", "Doncafe", "pije", "200 g", 3.10, "3850000000042"],
  ["Miell gruri 1kg", "Mulliri", "ushqime", "1 kg", 0.79, "3850000000059"],
  ["Sheqer 1kg", "Kristal", "ushqime", "1 kg", 1.05, "3850000000066"],
  ["Vaj luledielli 1L", "Zlatno", "ushqime", "1 L", 2.19, "3850000000073"],
  ["Makarona Spaghetti 500g", "Barilla", "ushqime", "500 g", 1.29, "8076800195057"],
  ["Oriz 1kg", "Sunce", "ushqime", "1 kg", 1.69, "3850000000080"],
  ["Vezë 10 copë", "Fermat Lokale", "ushqime", "10 copë", 2.30, "3850000000097"],
  ["Qumësht 1L 2.8%", "Bylmeti", "qumesht", "1 L", 1.09, "3850000000103"],
  ["Kos 500g", "Bylmeti", "qumesht", "500 g", 0.95, "3850000000110"],
  ["Djathë i bardhë 500g", "Sharri", "qumesht", "500 g", 3.40, "3850000000127"],
  ["Gjalpë 200g", "Bylmeti", "qumesht", "200 g", 2.10, "3850000000134"],
  ["Gjoks pule 1kg", "Pula e Kosovës", "mish", "1 kg", 5.20, "3850000000141"],
  ["Mish i grirë viçi 1kg", "Mishi Ynë", "mish", "1 kg", 7.90, "3850000000158"],
  ["Sallam pule 200g", "Mishi Ynë", "mish", "200 g", 1.85, "3850000000165"],
  ["Mollë 1kg", "Lokale", "peme-perime", "1 kg", 1.10, "3850000000172"],
  ["Banane 1kg", "Importuar", "peme-perime", "1 kg", 1.45, "3850000000189"],
  ["Domate 1kg", "Lokale", "peme-perime", "1 kg", 1.30, "3850000000196"],
  ["Patate 1kg", "Lokale", "peme-perime", "1 kg", 0.60, "3850000000202"],
  ["Çokollatë Milka 100g", "Milka", "embelsira", "100 g", 1.59, "7622210000000"],
  ["Biskota Plazma 300g", "Bambi", "embelsira", "300 g", 1.99, "3850000000219"],
  ["Pastë dhëmbësh 75ml", "Colgate", "higjiene", "75 ml", 1.89, "8714789000000"],
  ["Shampo 400ml", "Head & Shoulders", "higjiene", "400 ml", 4.29, "4015600000000"],
  ["Sapun dore 100g", "Dove", "higjiene", "100 g", 0.99, "8712561000000"],
  ["Letër higjienike 8 rrotulla", "Zewa", "shtepi", "8 copë", 3.25, "3850000000226"],
  ["Detergjent larje 3kg", "Ariel", "shtepi", "3 kg", 9.90, "8001090000000"],
  ["Lëng për enë 500ml", "Fairy", "shtepi", "500 ml", 1.79, "8001841000000"],
  ["Pelena Pampers 4 (50 copë)", "Pampers", "bebe", "50 copë", 12.90, "8001090100000"],
  ["Qumësht pluhur për bebe 400g", "Nutrilon", "bebe", "400 g", 9.50, "8712400000000"],
  ["Pizza e ngrirë 350g", "Dr. Oetker", "ngrira", "350 g", 2.99, "4001724000000"],
  ["Perime të ngrira 450g", "Bonduelle", "ngrira", "450 g", 1.75, "3083680000000"],
  ["Patate të skuqura të ngrira 1kg", "McCain", "ngrira", "1 kg", 2.45, "5000000000000"],
  ["Bateri AA 4 copë", "Duracell", "tjera", "4 copë", 3.50, "5000394000000"],
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295; // 0..1
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const DAY = 86_400_000;

export function buildDemoDataset(now = Date.now()): Dataset {
  const branches: Branch[] = [];
  const counters: Record<string, number> = {};
  for (const [city, chainId, hood] of BRANCH_SPEC) {
    const key = `${chainId}-${city}`;
    counters[key] = (counters[key] ?? 0) + 1;
    const n = counters[key];
    const c = CITIES.find((x) => x.slug === city)!;
    const chain = DEMO_CHAINS.find((x) => x.id === chainId)!;
    const h = hash(key + n);
    branches.push({
      id: `b-${chainId.slice(2)}-${city}-${n}`,
      chainId,
      name: `${chain.name} – ${c.name} ${n}`,
      citySlug: city,
      neighborhood: hood,
      address: `Adresë demo ${Math.floor(h * 90 + 1)}, ${hood ?? c.name}`,
      lat: round2(c.lat + (h - 0.5) * 0.03),
      lng: round2(c.lng + (hash(key + "x" + n) - 0.5) * 0.03),
      phone: null,
      hours: "08:00 – 22:00",
      active: true,
    });
  }

  const products: Product[] = PRODUCT_SPEC.map(([name, brand, cat, size, , barcode], i) => ({
    id: `p-${String(i + 1).padStart(3, "0")}`,
    name,
    brand,
    barcode,
    categorySlug: cat,
    description: `${name} – produkt shembull për demonstrim.`,
    size,
    createdAt: new Date(now - (PRODUCT_SPEC.length - i) * DAY).toISOString(),
    active: true,
  }));

  const prices: PriceRec[] = [];
  const promotions: Promo[] = [];
  const history: HistoryPoint[] = [];

  products.forEach((p, i) => {
    const base = PRODUCT_SPEC[i][4];
    for (const b of branches) {
      const k = `${p.id}|${b.id}`;
      if (hash(k + "m") < 0.11) continue; // produkti nuk gjendet në këtë degë
      const price = round2(base * FACTOR[b.chainId] * (0.97 + hash(k + "j") * 0.06));
      const age = Math.floor(hash(k + "a") * 22); // ditë
      const updatedAt = new Date(now - age * DAY).toISOString();
      const prev = hash(k + "p") < 0.3 ? round2(price * (1.03 + hash(k + "q") * 0.1)) : null;
      prices.push({ productId: p.id, branchId: b.id, price, previousPrice: prev, currency: "EUR", updatedAt, source: "demo", verified: "demo" });

      // historia: 8 pikat javore deri te çmimi aktual
      for (let w = 7; w >= 0; w--) {
        const noise = w === 0 ? 1 : 0.94 + hash(k + "h" + w) * 0.14;
        history.push({ productId: p.id, branchId: b.id, price: round2(price * noise), recordedAt: new Date(now - (w * 7 + age) * DAY).toISOString() });
      }

      if (hash(k + "d") < 0.14) {
        const pct = 0.1 + hash(k + "e") * 0.2;
        const original = round2(price / (1 - pct));
        promotions.push({
          id: `promo-${p.id}-${b.id}`,
          productId: p.id,
          branchId: b.id,
          originalPrice: original,
          promoPrice: price,
          startsAt: new Date(now - (1 + Math.floor(hash(k + "s") * 5)) * DAY).toISOString(),
          endsAt: new Date(now + (1 + Math.floor(hash(k + "t") * 13)) * DAY).toISOString(),
          active: true,
        });
      }
    }
  });

  return { isDemo: true, chains: DEMO_CHAINS, branches, products, prices, promotions, history };
}
