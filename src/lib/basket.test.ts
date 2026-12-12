import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDemoDataset } from "./demo-data.ts";
import { calcBasket, offersFor, searchProducts } from "./compare.ts";
import { CITIES } from "./cities.ts";

const ds = buildDemoDataset(Date.parse("2026-12-12T12:00:00Z"));

test("38 komuna", () => assert.equal(CITIES.length, 38));

test("ofertat respektojnë qytetin", () => {
  for (const o of offersFor(ds, "p-001", { city: "prizren" })) assert.equal(o.branch.citySlug, "prizren");
});

test("kërkimi respekton qytetin dhe ignoron diakritikët", () => {
  const r = searchProducts(ds, { q: "qumesht", city: "prishtine" });
  assert.ok(r.length > 0);
  for (const v of r) for (const o of v.offers) assert.equal(o.branch.citySlug, "prishtine");
});

test("shporta: produktet që mungojnë nuk numërohen si 0", () => {
  const items = ["p-001", "p-002", "p-003", "p-004", "p-005"].map((productId) => ({ productId, qty: 2 }));
  const res = calcBasket(ds, items, "prishtine");
  for (const row of res.incomplete) {
    assert.ok(row.missing.length > 0);
    const expected = row.lines.reduce((a, l) => a + l.sum, 0);
    assert.ok(Math.abs(expected - row.total) < 0.011);
  }
  for (let i = 1; i < res.complete.length; i++) assert.ok(res.complete[i - 1].total <= res.complete[i].total);
  if (res.cheapest) assert.equal(res.cheapest.complete, true);
});

test("shporta e zbrazët nuk jep rezultate", () => {
  const res = calcBasket(ds, [], "prishtine");
  assert.equal(res.cheapest, null);
});
