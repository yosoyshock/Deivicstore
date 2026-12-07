import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { cop } from "@/lib/config";
import { mapRow, type ProductRow } from "@/lib/catalog";
import { SIZES } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";

const STATUS: Record<string, string> = { draft: "Borrador", active: "Publicado", archived: "Archivado" };

const PAGE = 50;

export default async function AdminProducts({ searchParams }: PageProps<"/admin">) {
  await connection(); // se renderiza en cada visita (depende de la sesión)
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const q = one(sp.q).replace(/[,()%*\\]/g, " ").trim();
  const page = Math.max(1, Number(one(sp.p)) || 1);
  const supabase = await createClient();
  // Se leen solo 50 productos por página (antes se dibujaban todos de una vez: ~9 MB y 26 s).
  let query = supabase
    .from("products")
    .select("*, product_images(path, position), product_sizes(size, stock)", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1);
  if (q) query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%,color_name.ilike.%${q}%`);
  const { data, error, count } = await query;
  if (error) return <p className="text-danger font-semibold">No se pudo leer el catálogo: {error.message}</p>;
  const rows = data as ProductRow[];
  const total = count ?? rows.length;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (n: number) => `/admin?${new URLSearchParams({ ...(q ? { q } : {}), p: String(n) })}`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Productos <span className="text-muted font-semibold">({total})</span></h1>
        <div className="flex gap-3">
          <Link href="/admin/importar" className="btn btn-ghost !min-h-11">Importar CSV</Link>
          <Link href="/admin/productos/nuevo" className="btn btn-primary !min-h-11">Nuevo producto</Link>
        </div>
      </div>
      <form action="/admin" className="mt-4 flex gap-2"><input name="q" defaultValue={q} placeholder="Buscar por nombre, SKU o color" className="flex-1 max-w-md rounded-lg border border-line px-3 py-2 text-sm" /><button className="btn btn-ghost !min-h-10">Buscar</button>{q && <Link href="/admin" className="btn btn-ghost !min-h-10">Limpiar</Link>}</form>
      {rows.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-concrete p-8 text-center">Aún no hay productos. Crea uno o importa tu catálogo.</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted border-b border-line">
                <th className="py-2 pr-3 font-semibold">Producto</th><th className="pr-3 font-semibold">SKU</th><th className="pr-3 font-semibold">Precio</th><th className="pr-3 font-semibold">Stock</th><th className="pr-3 font-semibold">Estado</th><th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const p = mapRow(r);
                const stock = (r.product_sizes ?? []).reduce((n, s) => n + s.stock, 0);
                const sizesOut = SIZES.length - p.sizesOut.length;
                return (
                  <tr key={r.id} className="border-b border-line/60">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-concrete"><Image src={p.images[0] ?? "/logo1.png"} alt="" fill sizes="56px" className="object-cover" /></div>
                        <div><p className="font-bold">{r.name}</p><p className="text-muted">{r.color_name}</p></div>
                      </div>
                    </td>
                    <td className="pr-3 font-mono">{r.sku}</td>
                    <td className="pr-3">{cop(r.sale_price_cop ?? r.price_cop)}{r.sale_price_cop && <span className="text-muted line-through ml-2">{cop(r.price_cop)}</span>}</td>
                    <td className="pr-3">{stock} <span className="text-muted">({sizesOut} tallas)</span></td>
                    <td className="pr-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${r.status === "active" ? "bg-ok text-white" : "bg-concrete"}`}>{STATUS[r.status]}</span></td>
                    <td className="text-right"><Link href={`/admin/productos/${r.id}`} className="font-bold underline underline-offset-4">Editar</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-4 text-sm" aria-label="Páginas">
          {page > 1 ? <Link href={href(page - 1)} className="font-bold underline underline-offset-4">← Anterior</Link> : <span className="text-muted">← Anterior</span>}
          <span>Página {page} de {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className="font-bold underline underline-offset-4">Siguiente →</Link> : <span className="text-muted">Siguiente →</span>}
        </nav>
      )}
    </div>
  );
}
