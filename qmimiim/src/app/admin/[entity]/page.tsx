import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { entityBySlug, type Field } from "@/lib/admin-config";
import { deleteEntity, saveEntity } from "../actions";

export const dynamic = "force-dynamic";
const PAGE = 25;
type SP = Record<string, string | undefined>;
const get = (o: any, path: string) => path.split(".").reduce((a, k) => (a == null ? a : a[k]), o); // eslint-disable-line @typescript-eslint/no-explicit-any

export default async function EntityPage({ params, searchParams }: { params: Promise<{ entity: string }>; searchParams: Promise<SP> }) {
  const [{ entity }, sp] = await Promise.all([params, searchParams]);
  const ent = entityBySlug(entity);
  if (!ent) notFound();
  const { sb } = await requireAdmin();
  if (!sb) return <p className="text-sm text-slate-600">Konfiguro Supabase për të menaxhuar {ent.title.toLowerCase()}.</p>;

  const page = Math.max(1, Number(sp.page) || 1);
  const asc = ent.order === "name";
  const { data: rows, count } = await sb.from(ent.table).select(ent.select, { count: "exact" }).order(ent.order, { ascending: asc }).range((page - 1) * PAGE, page * PAGE - 1);
  const list = (rows ?? []) as any[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  const editing = sp.edit ? ((await sb.from(ent.table).select(ent.select).eq("id", sp.edit).maybeSingle()).data as any) : null; // eslint-disable-line @typescript-eslint/no-explicit-any

  const refs: Record<string, { id: string; name: string }[]> = {};
  for (const f of ent.fields) if (f.ref && !refs[f.ref.table]) {
    refs[f.ref.table] = ((await sb.from(f.ref.table).select(`id,${f.ref.label}`).order(f.ref.label).limit(1000)).data ?? []).map((r: any) => ({ id: r.id, name: r[f.ref!.label] })); // eslint-disable-line @typescript-eslint/no-explicit-any
  }
  const save = saveEntity.bind(null, ent.slug);
  const del = deleteEntity.bind(null, ent.slug);
  const val = (f: Field) => {
    const v = editing?.[f.name];
    if (v == null) return f.type === "checkbox" ? true : "";
    return f.type === "datetime" ? String(v).slice(0, 16) : v;
  };

  return (
    <div className="space-y-6">
      {sp.ok && <p role="status" className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800">✓ U ruajt me sukses.</p>}
      {sp.err && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{sp.err}</p>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section>
          <h2 className="section-title mb-3">{ent.title} <span className="text-sm font-normal text-slate-500">({count ?? 0})</span></h2>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{ent.columns.map((c) => <th key={c.key} className="px-4 py-2.5">{c.label}</th>)}<th /></tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} className="border-t border-slate-50">
                    {ent.columns.map((c) => { const v = get(r, c.key); return <td key={c.key} className="px-4 py-2">{typeof v === "boolean" ? (v ? "✓" : "–") : c.key.endsWith("_at") && v ? new Date(v).toLocaleString("sq-AL") : String(v ?? "–")}</td>; })}
                    <td className="whitespace-nowrap px-4 py-2 text-right">
                      <Link href={`/admin/${ent.slug}?edit=${r.id}`} className="mr-3 font-semibold text-brand-700 hover:underline">Ndrysho</Link>
                      <form action={del} className="inline"><input type="hidden" name="id" value={r.id} /><button className="font-semibold text-rose-600 hover:underline">Fshi</button></form>
                    </td>
                  </tr>
                ))}
                {list.length === 0 && <tr><td colSpan={ent.columns.length + 1} className="px-4 py-8 text-center text-slate-500">Asnjë rekord ende.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center justify-between text-sm">
            {page > 1 ? <Link className="btn-ghost" href={`/admin/${ent.slug}?page=${page - 1}`}>← Para</Link> : <span />}
            {(count ?? 0) > page * PAGE && <Link className="btn-ghost" href={`/admin/${ent.slug}?page=${page + 1}`}>Pas →</Link>}
          </div>
        </section>

        <section className="card h-fit p-5 xl:sticky xl:top-24">
          <h2 className="font-bold">{editing ? "Ndrysho rekordin" : `Shto: ${ent.title}`}</h2>
          <form action={save} className="mt-4 space-y-3">
            {editing && <input type="hidden" name="id" value={editing.id} />}
            {ent.fields.map((f) => (
              <div key={f.name}>
                {f.type === "checkbox" ? (
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={f.name} defaultChecked={Boolean(val(f))} className="accent-brand-600" /> {f.label}</label>
                ) : (
                  <>
                    <label className="label" htmlFor={f.name}>{f.label}{f.required && " *"}</label>
                    {f.type === "textarea" ? <textarea id={f.name} name={f.name} defaultValue={String(val(f))} rows={3} className="input" />
                      : f.type === "select" ? (
                        <select id={f.name} name={f.name} defaultValue={String(val(f))} required={f.required} className="input">
                          <option value="">{f.required ? "Zgjidh…" : "—"}</option>
                          {(f.options ?? refs[f.ref!.table].map((r) => ({ value: r.id, label: r.name }))).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      ) : f.type === "file" ? (
                        <>{editing?.[f.name] && <p className="mb-1 truncate text-xs text-slate-500">Aktuale: {editing[f.name]}</p>}<input id={f.name} name={f.name} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="input" /></>
                      ) : <input id={f.name} name={f.name} type={f.type === "datetime" ? "datetime-local" : f.type === "number" ? "number" : "text"} step={f.step} min={f.min} required={f.required} defaultValue={String(val(f))} className="input" />}
                  </>
                )}
              </div>
            ))}
            {ent.slug === "promotions" && <p className="text-xs text-slate-500">Orët ruhen në UTC.</p>}
            <div className="flex gap-2"><button className="btn-primary flex-1">{editing ? "Ruaj ndryshimet" : "Shto"}</button>{editing && <Link href={`/admin/${ent.slug}`} className="btn-ghost">Anulo</Link>}</div>
            {ent.slug === "prices" && <p className="text-xs text-slate-500">Nëse çmimi për këtë produkt+degë ekziston, përditësohet; historia ruhet automatikisht.</p>}
          </form>
        </section>
      </div>
    </div>
  );
}
