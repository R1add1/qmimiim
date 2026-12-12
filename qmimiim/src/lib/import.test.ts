import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsv, validateImport, type Ctx } from "./import.ts";

const ctx: Ctx = {
  chains: [{ id: "c1", name: "Viva Fresh Store" }],
  cities: [{ id: "k1", name: "Prishtinë" }, { id: "k2", name: "Prizren" }],
  branches: [{ id: "b1", chainId: "c1", cityId: "k1", name: "Viva – Dardani" }, { id: "b2", chainId: "c1", cityId: "k1", name: "Viva – Qendra" }],
  categories: [{ id: "cat1", slug: "pije", name: "Pije" }],
  barcodes: new Set(["111111"]),
};

test("CSV me presje, thonjëza dhe presje dhjetore", () => {
  const t = parseCsv('barkodi;emri;cmimi\n111111;"Coca; Cola";1,49\n');
  assert.deepEqual(t[1], ["111111", "Coca; Cola", "1,49"]);
});

test("validim: produkt ekzistues, të gjitha degët e qytetit", () => {
  const r = validateImport(parseCsv("barkodi,supermarketi,qyteti,cmimi\n111111,Viva Fresh Store,Prishtine,1.49"), ctx);
  assert.equal(r.errors.length, 0);
  assert.equal(r.prices.length, 2);
});

test("validim: gabime për rresht", () => {
  const csv = "barkodi,supermarketi,qyteti,cmimi,emri,kategoria,njesia\n111111,Viva Fresh Store,Prizren,1.5\n222222,Viva Fresh Store,Prishtinë,-3\n333333,Viva Fresh Store,Prishtinë,2,Ujë,Pije,L\n444444,Viva Fresh Store,Prishtinë,2,,Pije,L";
  const r = validateImport(parseCsv(csv), ctx);
  assert.equal(r.errors.length, 3);
  assert.equal(r.newProducts.length, 1);
  assert.equal(r.prices.length, 2);
});

test("kolona të munguara", () => {
  const r = validateImport(parseCsv("emri,cmimi\nX,1"), ctx);
  assert.match(r.errors[0].message, /Mungojnë/);
});
