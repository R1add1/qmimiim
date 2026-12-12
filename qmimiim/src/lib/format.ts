export const eur = (n: number) => `€${n.toFixed(2)}`;

export function dateSq(iso: string) {
  return new Intl.DateTimeFormat("sq-AL", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(iso));
}

export function daysLeft(iso: string, now = Date.now()) {
  return Math.max(0, Math.ceil((Date.parse(iso) - now) / 86_400_000));
}

export function daysAgo(iso: string, now = Date.now()) {
  return Math.floor((now - Date.parse(iso)) / 86_400_000);
}
