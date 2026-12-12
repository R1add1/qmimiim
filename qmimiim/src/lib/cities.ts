export type City = { slug: string; name: string; lat: number; lng: number };

// 38 komunat e Kosovës (koordinatat përafërsisht qendrat e komunave; përdoren vetëm për "Zbulo lokacionin tim").
export const CITIES: City[] = [
  { slug: "prishtine", name: "Prishtinë", lat: 42.6629, lng: 21.1655 },
  { slug: "prizren", name: "Prizren", lat: 42.2139, lng: 20.7397 },
  { slug: "peje", name: "Pejë", lat: 42.6593, lng: 20.2883 },
  { slug: "gjakove", name: "Gjakovë", lat: 42.3803, lng: 20.4308 },
  { slug: "mitrovice", name: "Mitrovicë", lat: 42.8914, lng: 20.8660 },
  { slug: "ferizaj", name: "Ferizaj", lat: 42.3702, lng: 21.1483 },
  { slug: "gjilan", name: "Gjilan", lat: 42.4635, lng: 21.4694 },
  { slug: "vushtrri", name: "Vushtrri", lat: 42.8231, lng: 20.9675 },
  { slug: "podujeve", name: "Podujevë", lat: 42.9107, lng: 21.1900 },
  { slug: "fushe-kosove", name: "Fushë Kosovë", lat: 42.6392, lng: 21.0961 },
  { slug: "lipjan", name: "Lipjan", lat: 42.5242, lng: 21.1262 },
  { slug: "suhareke", name: "Suharekë", lat: 42.3589, lng: 20.8256 },
  { slug: "rahovec", name: "Rahovec", lat: 42.3992, lng: 20.6547 },
  { slug: "malisheve", name: "Malishevë", lat: 42.4822, lng: 20.7458 },
  { slug: "drenas", name: "Drenas", lat: 42.6275, lng: 20.8886 },
  { slug: "skenderaj", name: "Skenderaj", lat: 42.7461, lng: 20.7892 },
  { slug: "kline", name: "Klinë", lat: 42.6205, lng: 20.5775 },
  { slug: "istog", name: "Istog", lat: 42.7800, lng: 20.4872 },
  { slug: "decan", name: "Deçan", lat: 42.5400, lng: 20.2894 },
  { slug: "junik", name: "Junik", lat: 42.4767, lng: 20.2742 },
  { slug: "dragash", name: "Dragash", lat: 42.0625, lng: 20.6533 },
  { slug: "kacanik", name: "Kaçanik", lat: 42.2319, lng: 21.2597 },
  { slug: "shtime", name: "Shtime", lat: 42.4331, lng: 21.0397 },
  { slug: "viti", name: "Viti", lat: 42.3200, lng: 21.3597 },
  { slug: "kamenice", name: "Kamenicë", lat: 42.5772, lng: 21.5794 },
  { slug: "novoberde", name: "Novobërdë", lat: 42.6167, lng: 21.4333 },
  { slug: "leposaviq", name: "Leposaviq", lat: 43.1033, lng: 20.8031 },
  { slug: "zubin-potok", name: "Zubin Potok", lat: 42.9139, lng: 20.6881 },
  { slug: "zvecan", name: "Zveçan", lat: 42.9086, lng: 20.8397 },
  { slug: "gracanice", name: "Graçanicë", lat: 42.6008, lng: 21.1928 },
  { slug: "obiliq", name: "Obiliq", lat: 42.6867, lng: 21.0719 },
  { slug: "hani-i-elezit", name: "Hani i Elezit", lat: 42.1503, lng: 21.2972 },
  { slug: "mamushe", name: "Mamusha", lat: 42.3300, lng: 20.7200 },
  { slug: "ranillug", name: "Ranillug", lat: 42.4833, lng: 21.5833 },
  { slug: "partesh", name: "Partesh", lat: 42.4000, lng: 21.4333 },
  { slug: "kllokot", name: "Kllokot", lat: 42.3667, lng: 21.3833 },
  // Lista e kërkuar kishte 36 emra; shtohen Shtërpcë dhe Mitrovicë e Veriut për të arritur 38 komunat zyrtare.
  { slug: "shterpce", name: "Shtërpcë", lat: 42.2392, lng: 21.0236 },
  { slug: "mitrovice-e-veriut", name: "Mitrovicë e Veriut", lat: 42.8960, lng: 20.8640 },
];

export const DEFAULT_CITY = "prishtine";
export const CITY_COOKIE = "qi_city";

export function cityBySlug(slug: string | null | undefined): City | undefined {
  return CITIES.find((c) => c.slug === slug);
}

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export function nearestCity(lat: number, lng: number): City {
  return CITIES.reduce((best, c) =>
    haversineKm(lat, lng, c.lat, c.lng) < haversineKm(lat, lng, best.lat, best.lng) ? c : best,
  );
}

export const NEIGHBORHOODS: Record<string, string[]> = {
  prishtine: ["Dardani", "Ulpianë", "Veternik", "Bregu i Diellit", "Mati", "Qendra"],
};
