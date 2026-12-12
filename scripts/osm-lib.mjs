// Ndihmës i përbashkët: lidh dyqanet nga OpenStreetMap me zinxhirët dhe komunat.
export const CHAINS = [
  { slug: "viva-fresh-store", name: "Viva Fresh Store", re: /viva/i },
  { slug: "meridian-express", name: "Meridian Express", re: /meridian/i },
  { slug: "etc", name: "ETC", re: /(^|[^a-z])etc([^a-z]|$)/i },
  { slug: "interex", name: "Interex", re: /interex/i },
  { slug: "spar", name: "SPAR", re: /(^|[^a-z])spar([^a-z]|$)/i },
  { slug: "albi-market", name: "Albi Market", re: /albi/i },
];
export const OTHER = { slug: "markete-te-tjera", name: "Markete të tjera" };

export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export function matchChain(tags) {
  const hay = `${tags.brand ?? ""} ${tags.name ?? ""} ${tags.operator ?? ""}`;
  return CHAINS.find((c) => c.re.test(hay)) ?? null;
}

const km = (aLat, aLng, bLat, bLng) => {
  const r = Math.PI / 180, dLat = (bLat - aLat) * r, dLng = (bLng - aLng) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};

export function cityFor(tags, lat, lng, cities) {
  const byName = cities.find((c) => norm(c.name) === norm(tags["addr:city"] ?? tags["addr:municipality"] ?? ""));
  if (byName) return byName.slug;
  return cities.reduce((b, c) => (km(lat, lng, c.lat, c.lng) < km(lat, lng, b.lat, b.lng) ? c : b)).slug;
}
