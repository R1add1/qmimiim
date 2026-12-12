// Gjeneron supabase/seed.sql nga të dhënat DEMO (fiktive). Ekzekuto: npm run seed:gen
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { CITIES, NEIGHBORHOODS } from "../src/lib/cities.ts";
import { CATEGORIES, buildDemoDataset } from "../src/lib/demo-data.ts";

const uuid = (s: string) => { const h = createHash("md5").update(s).digest("hex"); return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`; };
const q = (s: string | null) => (s == null ? "null" : `'${s.replace(/'/g, "''")}'`);
const ds = buildDemoDataset(Date.now());
const o: string[] = ["-- TË DHËNA DEMO FIKTIVE – jo çmime reale. Gjeneruar nga scripts/gen-seed.ts", "begin;"];

o.push("insert into cities (slug,name) values\n" + CITIES.map((c) => `(${q(c.slug)},${q(c.name)})`).join(",\n") + "\non conflict (slug) do nothing;");
o.push("insert into product_categories (slug,name,icon) values\n" + CATEGORIES.map((c) => `(${q(c.slug)},${q(c.name)},${q(c.icon)})`).join(",\n") + "\non conflict (slug) do nothing;");
o.push("insert into neighborhoods (city_id,name) select id, n from cities, unnest(array[" + (NEIGHBORHOODS.prishtine.map((n) => q(n)).join(",")) + "]) n where slug='prishtine' on conflict do nothing;");
o.push("insert into supermarkets (id,slug,name,description,brand_color) values\n" + ds.chains.map((c) => `(${q(uuid(c.id))},${q(c.slug)},${q(c.name)},${q(c.description)},${q(c.color)})`).join(",\n") + "\non conflict (slug) do nothing;");
o.push("insert into supermarket_branches (id,supermarket_id,city_id,neighborhood_id,name,address,latitude,longitude,phone,opening_hours) values\n" + ds.branches.map((b) =>
  `(${q(uuid(b.id))},${q(uuid(b.chainId))},(select id from cities where slug=${q(b.citySlug)}),` +
  (b.neighborhood ? `(select n.id from neighborhoods n join cities c on c.id=n.city_id where c.slug=${q(b.citySlug)} and n.name=${q(b.neighborhood)})` : "null") +
  `,${q(b.name)},${q(b.address)},${b.lat},${b.lng},null,${q(b.hours)})`).join(",\n") + "\non conflict (id) do nothing;");
o.push("insert into products (id,name,brand,barcode,category_id,description,size_value,unit) values\n" + ds.products.map((p) => {
  const [v, ...u] = p.size.split(" ");
  return `(${q(uuid(p.id))},${q(p.name)},${q(p.brand)},${q(p.barcode)},(select id from product_categories where slug=${q(p.categorySlug)}),${q(p.description)},${Number(v) || "null"},${q(u.join(" ") || "copë")})`;
}).join(",\n") + "\non conflict (id) do nothing;");
for (let i = 0; i < ds.prices.length; i += 400) {
  o.push("insert into product_prices (product_id,branch_id,price,previous_price,updated_at,source,verification_status) values\n" +
    ds.prices.slice(i, i + 400).map((r) => `(${q(uuid(r.productId))},${q(uuid(r.branchId))},${r.price},${r.previousPrice ?? "null"},${q(r.updatedAt)},'demo','demo')`).join(",\n") + "\non conflict (product_id,branch_id) do nothing;");
}
o.push("insert into promotions (product_id,branch_id,original_price,promo_price,starts_at,ends_at) values\n" + ds.promotions.map((r) => `(${q(uuid(r.productId))},${q(uuid(r.branchId))},${r.originalPrice},${r.promoPrice},${q(r.startsAt)},${q(r.endsAt)})`).join(",\n") + ";");
o.push("commit;");
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), o.join("\n\n") + "\n");
console.log("seed.sql:", ds.products.length, "produkte,", ds.prices.length, "çmime,", ds.promotions.length, "promocione");
