import { NextResponse } from "next/server";
import { readSheet } from "read-excel-file/node";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import { parseCsv, validateImport, type Cell, type Ctx } from "@/lib/import";
import { invalidateDatasetCache } from "@/lib/data";

export const runtime = "nodejs";
const MAX_BYTES = 5 * 1024 * 1024;

// POST multipart: file (.csv | .xlsx), mode = "validate" | "commit". Vetëm admin (sesion + RLS).
export async function POST(req: Request) {
  if (!supabaseConfigured) return NextResponse.json({ error: "Supabase nuk është konfiguruar." }, { status: 503 });
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Duhet të hysh në llogari." }, { status: 401 });
  const { data: role } = await sb.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (!role) return NextResponse.json({ error: "Nuk ke leje." }, { status: 403 });

  const form = await req.formData();
  const file = form.get("file");
  const mode = form.get("mode") === "commit" ? "commit" : "validate";
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Zgjidh një skedar." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Skedari është mbi 5 MB." }, { status: 413 });

  const name = file.name.toLowerCase();
  let table: Cell[][];
  try {
    if (name.endsWith(".xlsx")) table = (await readSheet(Buffer.from(await file.arrayBuffer()))) as Cell[][];
    else if (name.endsWith(".csv") || name.endsWith(".txt")) table = parseCsv(await file.text());
    else return NextResponse.json({ error: "Formate të pranuara: .csv ose .xlsx (Excel e vjetër .xls: ruaje si .xlsx ose .csv)." }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: `Skedari nuk u lexua: ${(e as Error).message}` }, { status: 400 });
  }

  const [chains, cities, branches, cats, prods] = await Promise.all([
    sb.from("supermarkets").select("id,name"), sb.from("cities").select("id,name"),
    sb.from("supermarket_branches").select("id,supermarket_id,city_id,name").eq("active", true),
    sb.from("product_categories").select("id,slug,name"), sb.from("products").select("barcode").not("barcode", "is", null).limit(100000),
  ]);
  const dbErr = [chains, cities, branches, cats, prods].find((r) => r.error);
  if (dbErr?.error) return NextResponse.json({ error: dbErr.error.message }, { status: 500 });
  const ctx: Ctx = {
    chains: chains.data!, cities: cities.data!, categories: cats.data!,
    branches: branches.data!.map((b) => ({ id: b.id, chainId: b.supermarket_id, cityId: b.city_id, name: b.name })),
    barcodes: new Set(prods.data!.map((p) => p.barcode as string)),
  };
  const result = validateImport(table, ctx);
  const summary = { total: result.total, validPrices: result.prices.length, newProducts: result.newProducts.length, errors: result.errors.slice(0, 200), errorCount: result.errors.length, warnings: result.warnings.slice(0, 50) };
  if (mode === "validate") return NextResponse.json({ mode, ...summary });

  // Commit: rreshtat e vlefshëm futen; rreshtat me gabime raportohen dhe anashkalohen.
  if (result.prices.length === 0) return NextResponse.json({ error: "Asnjë rresht i vlefshëm për import.", ...summary }, { status: 422 });
  const source = name.endsWith(".xlsx") ? "excel" : "csv";
  for (let i = 0; i < result.newProducts.length; i += 500) {
    const { error } = await sb.from("products").upsert(result.newProducts.slice(i, i + 500), { onConflict: "barcode", ignoreDuplicates: true });
    if (error) return NextResponse.json({ error: `Produktet: ${error.message}` }, { status: 500 });
  }
  const barcodes = [...new Set(result.prices.map((p) => p.barcode))];
  const idBy = new Map<string, string>();
  for (let i = 0; i < barcodes.length; i += 300) {
    const { data, error } = await sb.from("products").select("id,barcode").in("barcode", barcodes.slice(i, i + 300));
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    data.forEach((p) => idBy.set(p.barcode as string, p.id));
  }
  const rows = result.prices.map((p) => ({ product_id: idBy.get(p.barcode)!, branch_id: p.branchId, price: p.price, previous_price: p.previous, source, verification_status: "unverified", updated_at: new Date().toISOString() }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await sb.from("product_prices").upsert(rows.slice(i, i + 500), { onConflict: "product_id,branch_id" });
    if (error) return NextResponse.json({ error: `Çmimet: ${error.message}`, imported: i }, { status: 500 });
  }
  invalidateDatasetCache();
  return NextResponse.json({ mode, imported: rows.length, ...summary });
}
