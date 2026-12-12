export type FieldType = "text" | "number" | "textarea" | "checkbox" | "select" | "datetime" | "file";
export type Field = {
  name: string; label: string; type: FieldType; required?: boolean; step?: string; min?: number;
  ref?: { table: string; label: string }; options?: { value: string; label: string }[]; bucket?: string; slugFrom?: string;
};
export type Entity = {
  slug: string; title: string; table: string; select: string; order: string; fields: Field[];
  columns: { key: string; label: string }[]; upsertOn?: string;
};

const SOURCES = ["admin", "csv", "excel", "api", "feed"].map((v) => ({ value: v, label: v }));
const VERIF = [{ value: "unverified", label: "I pa-verifikuar" }, { value: "verified", label: "Verifikuar" }, { value: "demo", label: "DEMO" }];

export const ENTITIES: Entity[] = [
  {
    slug: "supermarkets", title: "Supermarketet", table: "supermarkets", order: "name", select: "id,name,slug,description,brand_color,logo_url,active",
    columns: [{ key: "name", label: "Emri" }, { key: "slug", label: "Slug" }, { key: "active", label: "Aktiv" }],
    fields: [
      { name: "name", label: "Emri", type: "text", required: true },
      { name: "slug", label: "Slug (URL)", type: "text", required: true, slugFrom: "name" },
      { name: "description", label: "Përshkrimi", type: "textarea" },
      { name: "brand_color", label: "Ngjyra (#hex)", type: "text" },
      { name: "logo_url", label: "Logoja", type: "file", bucket: "logos" },
      { name: "active", label: "Aktiv", type: "checkbox" },
    ],
  },
  {
    slug: "neighborhoods", title: "Lagjet", table: "neighborhoods", order: "name", select: "id,name,city_id,cities(name)",
    columns: [{ key: "name", label: "Lagjja" }, { key: "cities.name", label: "Komuna" }],
    fields: [
      { name: "city_id", label: "Komuna", type: "select", required: true, ref: { table: "cities", label: "name" } },
      { name: "name", label: "Lagjja", type: "text", required: true },
    ],
  },
  {
    slug: "branches", title: "Degët", table: "supermarket_branches", order: "name",
    select: "id,name,address,latitude,longitude,phone,opening_hours,image_url,active,supermarket_id,city_id,neighborhood_id,cities(name),supermarkets(name)",
    columns: [{ key: "name", label: "Dega" }, { key: "supermarkets.name", label: "Marketi" }, { key: "cities.name", label: "Komuna" }, { key: "active", label: "Aktive" }],
    fields: [
      { name: "supermarket_id", label: "Supermarketi", type: "select", required: true, ref: { table: "supermarkets", label: "name" } },
      { name: "city_id", label: "Komuna", type: "select", required: true, ref: { table: "cities", label: "name" } },
      { name: "neighborhood_id", label: "Lagjja", type: "select", ref: { table: "neighborhoods", label: "name" } },
      { name: "name", label: "Emri i degës", type: "text", required: true },
      { name: "address", label: "Adresa", type: "text", required: true },
      { name: "latitude", label: "Latitude", type: "number", step: "any" },
      { name: "longitude", label: "Longitude", type: "number", step: "any" },
      { name: "phone", label: "Telefoni", type: "text" },
      { name: "opening_hours", label: "Orari", type: "text" },
      { name: "image_url", label: "Foto", type: "file", bucket: "product-images" },
      { name: "active", label: "Aktive", type: "checkbox" },
    ],
  },
  {
    slug: "products", title: "Produktet", table: "products", order: "name",
    select: "id,name,brand,barcode,description,size_value,unit,image_url,active,category_id,product_categories(name)",
    columns: [{ key: "name", label: "Emri" }, { key: "brand", label: "Marka" }, { key: "barcode", label: "Barkodi" }, { key: "product_categories.name", label: "Kategoria" }],
    fields: [
      { name: "name", label: "Emri", type: "text", required: true },
      { name: "brand", label: "Marka", type: "text" },
      { name: "category_id", label: "Kategoria", type: "select", required: true, ref: { table: "product_categories", label: "name" } },
      { name: "barcode", label: "Barkodi", type: "text" },
      { name: "size_value", label: "Madhësia/Vëllimi", type: "number", step: "any", min: 0 },
      { name: "unit", label: "Njësia (L, kg, g, copë…)", type: "text", required: true },
      { name: "description", label: "Përshkrimi", type: "textarea" },
      { name: "image_url", label: "Foto", type: "file", bucket: "product-images" },
      { name: "active", label: "Aktiv", type: "checkbox" },
    ],
  },
  {
    slug: "prices", title: "Çmimet", table: "product_prices", order: "updated_at", upsertOn: "product_id,branch_id",
    select: "id,product_id,branch_id,price,previous_price,source,verification_status,updated_at,products(name),supermarket_branches(name)",
    columns: [{ key: "products.name", label: "Produkti" }, { key: "supermarket_branches.name", label: "Dega" }, { key: "price", label: "Çmimi €" }, { key: "previous_price", label: "Më parë €" }, { key: "verification_status", label: "Statusi" }, { key: "updated_at", label: "Përditësuar" }],
    fields: [
      { name: "product_id", label: "Produkti", type: "select", required: true, ref: { table: "products", label: "name" } },
      { name: "branch_id", label: "Dega", type: "select", required: true, ref: { table: "supermarket_branches", label: "name" } },
      { name: "price", label: "Çmimi (€)", type: "number", step: "0.01", min: 0.01, required: true },
      { name: "previous_price", label: "Çmimi i mëparshëm (€)", type: "number", step: "0.01", min: 0.01 },
      { name: "source", label: "Burimi", type: "select", options: SOURCES, required: true },
      { name: "verification_status", label: "Verifikimi", type: "select", options: VERIF, required: true },
    ],
  },
  {
    slug: "promotions", title: "Promocionet", table: "promotions", order: "ends_at",
    select: "id,product_id,branch_id,original_price,promo_price,starts_at,ends_at,active,products(name),supermarket_branches(name)",
    columns: [{ key: "products.name", label: "Produkti" }, { key: "supermarket_branches.name", label: "Dega" }, { key: "original_price", label: "Origjinali €" }, { key: "promo_price", label: "Promo €" }, { key: "ends_at", label: "Skadon" }, { key: "active", label: "Aktive" }],
    fields: [
      { name: "product_id", label: "Produkti", type: "select", required: true, ref: { table: "products", label: "name" } },
      { name: "branch_id", label: "Dega", type: "select", required: true, ref: { table: "supermarket_branches", label: "name" } },
      { name: "original_price", label: "Çmimi origjinal (€)", type: "number", step: "0.01", min: 0.01, required: true },
      { name: "promo_price", label: "Çmimi me zbritje (€)", type: "number", step: "0.01", min: 0.01, required: true },
      { name: "starts_at", label: "Fillon", type: "datetime", required: true },
      { name: "ends_at", label: "Skadon", type: "datetime", required: true },
      { name: "active", label: "Aktive", type: "checkbox" },
    ],
  },
];

export const entityBySlug = (s: string) => ENTITIES.find((e) => e.slug === s);
