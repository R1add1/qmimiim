// Kthen data/osm-branches.json në supabase/branches-osm.sql (degë reale, pa çmime).
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
// @ts-expect-error – modul .mjs pa tipa
import { CHAINS, OTHER } from "./osm-lib.mjs";

const uuid = (s: string) => { const h = createHash("md5").update(s).digest("hex"); return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`; };
const q = (s: string | null) => (s == null ? "null" : `'${String(s).replace(/'/g, "''")}'`);
const d = JSON.parse(readFileSync(new URL("../data/osm-branches.json", import.meta.url), "utf8"));
const chains = [...CHAINS, OTHER] as { slug: string; name: string }[];
const o = ["-- Degë reale nga OpenStreetMap (ODbL). Pa çmime: çmimet futen veçmas nga admini/importi.", "begin;",
  "insert into supermarkets (slug,name,description) values\n" + chains.map((c) => `(${q(c.slug)},${q(c.name)},'')`).join(",\n") + "\non conflict (slug) do nothing;"];
for (let i = 0; i < d.branches.length; i += 300) {
  o.push("insert into supermarket_branches (id,supermarket_id,city_id,name,address,latitude,longitude,phone,opening_hours) values\n" +
    d.branches.slice(i, i + 300).map((b: any) => `(${q(uuid(b.osmId))},(select id from supermarkets where slug=${q(b.chain)}),(select id from cities where slug=${q(b.city)}),${q(b.name)},${q(b.address ?? "Adresa nuk është dhënë")},${b.lat},${b.lng},${q(b.phone)},${q(b.hours)})`).join(",\n") + "\non conflict (id) do nothing;"); // eslint-disable-line @typescript-eslint/no-explicit-any
}
o.push("commit;");
writeFileSync(new URL("../supabase/branches-osm.sql", import.meta.url), o.join("\n\n") + "\n");
console.log("✓ supabase/branches-osm.sql:", d.branches.length, "degë");
