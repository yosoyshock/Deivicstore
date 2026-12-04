import { fetchAll } from "@/lib/fetch-all";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { cop } from "@/lib/config";
import { mapRow, type ProductRow } from "@/lib/catalog";
import { SIZES } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";

const STATUS: Record<string, string> = { draft: "Borrador", active: "Publicado", archived: "Archivado" };

export default async function AdminProducts() {
  await connection(); // se renderiza en cada visita (depende de la sesión)
  const supabase = await createClient();
  const { data, error } = await fetchAll<ProductRow>((a, b) => supabase
    .from("products")
    .select("*, product_images(path, position), product_sizes(size, stock)")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(a, b));
  if (error) return <p className="text-danger font-semibold">No se pudo leer el catálogo: {error.message}</p>;
  const rows = data as ProductRow[];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Productos <span className="text-muted font-semibold">({rows.length})</span></h1>
        <div className="flex gap-3">
          <Link href="/admin/importar" className="btn btn-ghost !min-h-11">Importar CSV</Link>
          <Link href="/admin/productos/nuevo" className="btn btn-primary !min-h-11">Nuevo producto</Link>
        </div>
      </div>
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
    </div>
  );
}
