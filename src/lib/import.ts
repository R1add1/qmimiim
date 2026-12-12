/** Parsimi dhe validimi i importit CSV/Excel të çmimeve. Funksione të pastra (të testueshme). */

export type Cell = string | number | boolean | Date | null | undefined;

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ë/g, "e").replace(/ç/g, "c").replace(/[^a-z0-9]+/g, " ").trim();

const ALIASES: Record<string, string> = {
  barkodi: "barcode", barcode: "barcode", ean: "barcode",
  emri: "name", name: "name", produkti: "name",
  marka: "brand", brand: "brand",
  kategoria: "category", category: "category",
  madhesia: "size", size: "size", vellimi: "size",
  njesia: "unit", unit: "unit",
  supermarketi: "chain", market: "chain", chain: "chain", marketi: "chain",
  qyteti: "city", komuna: "city", city: "city",
  dega: "branch", branch: "branch",
  cmimi: "price", price: "price",
  "cmimi i meparshem": "previous", "cmimi meparshem": "previous", previous_price: "previous", "previous price": "previous", previous: "previous",
};

export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const first = src.split(/\r?\n/, 1)[0] ?? "";
  const delim = [";", "\t", ","].map((d) => [d, first.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [], cur = "", q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"') { if (src[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && src[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some((x) => x.trim() !== "")) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

export type Ctx = {
  chains: { id: string; name: string }[];
  cities: { id: string; name: string }[];
  branches: { id: string; chainId: string; cityId: string; name: string }[];
  categories: { id: string; slug: string; name: string }[];
  barcodes: Set<string>; // produktet ekzistuese
};

export type NewProduct = { barcode: string; name: string; brand: string; category_id: string; size_value: number | null; unit: string };
export type PriceRow = { barcode: string; branchId: string; price: number; previous: number | null };
export type ImportResult = {
  total: number; prices: PriceRow[]; newProducts: NewProduct[];
  errors: { row: number; message: string }[]; warnings: { row: number; message: string }[];
};

const MAX_ROWS = 5000;

function toNum(v: Cell): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : NaN;
  const s = String(v).replace(/[€\s]/g, "");
  const n = Number(s.includes(",") && !s.includes(".") ? s.replace(",", ".") : s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
}
const str = (v: Cell) => (v == null ? "" : String(v).trim());

export function validateImport(table: Cell[][], ctx: Ctx): ImportResult {
  const out: ImportResult = { total: 0, prices: [], newProducts: [], errors: [], warnings: [] };
  if (table.length < 2) { out.errors.push({ row: 1, message: "Skedari është bosh ose ka vetëm kokën." }); return out; }
  const header = table[0].map((h) => ALIASES[norm(str(h))] ?? "");
  const need = ["barcode", "chain", "city", "price"];
  const missing = need.filter((k) => !header.includes(k));
  if (missing.length) { out.errors.push({ row: 1, message: `Mungojnë kolonat: ${missing.join(", ")}. Kolona të pranuara: barkodi, emri, marka, kategoria, madhesia, njesia, supermarketi, qyteti, dega, cmimi, cmimi_i_meparshem.` }); return out; }
  const body = table.slice(1);
  if (body.length > MAX_ROWS) { out.errors.push({ row: 1, message: `Maksimumi është ${MAX_ROWS} rreshta për import.` }); return out; }

  const chainBy = new Map(ctx.chains.map((c) => [norm(c.name), c]));
  const cityBy = new Map(ctx.cities.map((c) => [norm(c.name), c]));
  const catBy = new Map(ctx.categories.flatMap((c) => [[norm(c.name), c], [norm(c.slug), c]] as const));
  const seen = new Set<string>();
  const newByBarcode = new Map<string, NewProduct>();

  body.forEach((cells, idx) => {
    const rowNo = idx + 2;
    if (cells.every((c) => str(c) === "")) return;
    out.total++;
    const r: Record<string, Cell> = {};
    header.forEach((k, i) => { if (k) r[k] = cells[i]; });
    const err = (message: string) => out.errors.push({ row: rowNo, message });

    const barcode = str(r.barcode).replace(/\.0$/, "");
    if (!/^[0-9A-Za-z-]{4,32}$/.test(barcode)) return err("Barkodi mungon ose është i pavlefshëm.");
    const price = toNum(r.price);
    if (price == null || Number.isNaN(price) || price <= 0 || price > 100000) return err("Çmimi duhet të jetë numër pozitiv.");
    const previous = toNum(r.previous);
    if (previous != null && (Number.isNaN(previous) || previous <= 0)) return err("Çmimi i mëparshëm është i pavlefshëm.");
    const chain = chainBy.get(norm(str(r.chain)));
    if (!chain) return err(`Supermarketi “${str(r.chain)}” nuk ekziston.`);
    const city = cityBy.get(norm(str(r.city)));
    if (!city) return err(`Komuna “${str(r.city)}” nuk ekziston.`);

    let targets = ctx.branches.filter((b) => b.chainId === chain.id && b.cityId === city.id);
    const branchName = str(r.branch);
    if (branchName) targets = targets.filter((b) => norm(b.name).includes(norm(branchName)));
    if (targets.length === 0) return err(`Nuk ka degë${branchName ? ` “${branchName}”` : ""} për ${chain.name} në ${city.name}.`);

    if (!ctx.barcodes.has(barcode) && !newByBarcode.has(barcode)) {
      const name = str(r.name), cat = catBy.get(norm(str(r.category))), unit = str(r.unit);
      if (!name) return err("Produkt i ri: emri mungon.");
      if (!cat) return err(`Produkt i ri: kategoria “${str(r.category)}” nuk ekziston.`);
      if (!unit) return err("Produkt i ri: njësia mungon.");
      const size = toNum(r.size);
      if (Number.isNaN(size)) return err("Madhësia e pavlefshme.");
      newByBarcode.set(barcode, { barcode, name, brand: str(r.brand), category_id: cat.id, size_value: size, unit });
    }
    for (const b of targets) {
      const key = `${barcode}|${b.id}`;
      if (seen.has(key)) { out.warnings.push({ row: rowNo, message: "Dublikatë (barkod+degë) – u mor rreshti i fundit." }); out.prices = out.prices.filter((p) => !(p.barcode === barcode && p.branchId === b.id)); }
      seen.add(key);
      out.prices.push({ barcode, branchId: b.id, price, previous });
    }
  });
  out.newProducts = [...newByBarcode.values()];
  return out;
}
