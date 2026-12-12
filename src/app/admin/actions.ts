"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { entityBySlug } from "@/lib/admin-config";
import { invalidateDatasetCache } from "@/lib/data";

const NOT_NULL_TEXT = new Set(["brand", "description"]);
const MAX_IMG = 2 * 1024 * 1024;
const IMG_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/svg+xml": "svg" };
const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export async function saveEntity(slug: string, formData: FormData) {
  const { sb } = await requireAdmin();
  const ent = entityBySlug(slug);
  if (!sb || !ent) redirect(`/admin?err=${encodeURIComponent("Konfiguro Supabase për të ruajtur.")}`);
  const id = String(formData.get("id") ?? "");
  const row: Record<string, unknown> = {};
  let error: string | null = null;

  for (const f of ent.fields) {
    const raw = formData.get(f.name);
    const str = typeof raw === "string" ? raw.trim() : "";
    if (f.type === "checkbox") { row[f.name] = raw === "on"; continue; }
    if (f.type === "file") {
      const file = raw instanceof File ? raw : null;
      if (!file || file.size === 0) continue;
      const ext = IMG_TYPES[file.type];
      if (!ext) { error = `${f.label}: lejohen vetëm PNG, JPG, WEBP ose SVG.`; break; }
      if (file.size > MAX_IMG) { error = `${f.label}: skedari është mbi 2 MB.`; break; }
      const path = `${slug}/${randomUUID()}.${ext}`;
      const up = await sb.storage.from(f.bucket!).upload(path, file, { contentType: file.type });
      if (up.error) { error = `Ngarkimi dështoi: ${up.error.message}`; break; }
      row[f.name] = sb.storage.from(f.bucket!).getPublicUrl(path).data.publicUrl;
      continue;
    }
    let val: unknown = str;
    if (f.slugFrom && !str) val = slugify(String(formData.get(f.slugFrom) ?? ""));
    if (f.type === "number") {
      if (str === "") val = null;
      else { const n = Number(str.replace(",", ".")); if (!Number.isFinite(n) || (f.min != null && n < f.min)) { error = `${f.label}: vlerë e pavlefshme.`; break; } val = n; }
    } else if (f.type === "datetime") {
      if (str === "") val = null; else { const d = new Date(str); if (Number.isNaN(d.getTime())) { error = `${f.label}: datë e pavlefshme.`; break; } val = d.toISOString(); }
    } else if (str === "") {
      val = NOT_NULL_TEXT.has(f.name) ? "" : null;
    }
    if (f.required && (val === null || val === "")) { error = `${f.label} është i detyrueshëm.`; break; }
    if (f.name === "brand_color") { if (val === null) continue; if (!/^#[0-9a-fA-F]{6}$/.test(String(val))) { error = "Ngjyra duhet të jetë si #16a34a."; break; } }
    row[f.name] = val;
  }

  if (!error && slug === "promotions") {
    if (Number(row.promo_price) >= Number(row.original_price)) error = "Çmimi me zbritje duhet të jetë më i vogël se origjinali.";
    else if (Date.parse(String(row.ends_at)) <= Date.parse(String(row.starts_at))) error = "Data e skadimit duhet të jetë pas fillimit.";
  }

  if (!error) {
    const res = ent.upsertOn
      ? await sb.from(ent.table).upsert(row, { onConflict: ent.upsertOn })
      : id ? await sb.from(ent.table).update(row).eq("id", id) : await sb.from(ent.table).insert(row);
    if (res.error) error = res.error.code === "23505" ? "Ekziston tashmë një rekord me këtë vlerë unike." : res.error.message;
  }
  if (error) redirect(`/admin/${slug}?${id ? `edit=${id}&` : ""}err=${encodeURIComponent(error)}`);
  invalidateDatasetCache();
  revalidatePath("/", "layout");
  redirect(`/admin/${slug}?ok=1`);
}

export async function deleteEntity(slug: string, formData: FormData) {
  const { sb } = await requireAdmin();
  const ent = entityBySlug(slug);
  const id = String(formData.get("id") ?? "");
  if (!sb || !ent || !id) redirect("/admin");
  const { error } = await sb.from(ent.table).delete().eq("id", id);
  if (error) redirect(`/admin/${slug}?err=${encodeURIComponent(error.message)}`);
  invalidateDatasetCache();
  revalidatePath("/", "layout");
  redirect(`/admin/${slug}?ok=1`);
}

export async function setUserActive(formData: FormData) {
  const { sb, user } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!sb || !id) redirect("/admin");
  if (id === user?.id) redirect("/admin/users?err=" + encodeURIComponent("Nuk mund ta çaktivizosh veten."));
  const { error } = await sb.from("user_profiles").update({ is_active: formData.get("active") === "1" }).eq("id", id);
  if (error) redirect("/admin/users?err=" + encodeURIComponent(error.message));
  redirect("/admin/users?ok=1");
}
