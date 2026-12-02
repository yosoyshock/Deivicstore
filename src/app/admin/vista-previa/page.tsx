import { notFound } from "next/navigation";
import InventoryManager, { type InvRow } from "@/components/admin/InventoryManager";
import { loadLocalCatalog } from "@/lib/catalogo-local";

/** Vista previa del inventario con el catálogo local. Solo existe cuando CATALOGO_LOCAL=1 (no toca Supabase). */
export default function VistaPrevia() {
  if (process.env.CATALOGO_LOCAL !== "1" || process.env.VERCEL) notFound();
  const rows: InvRow[] = loadLocalCatalog().map((p) => ({
    id: p.slug, name: p.name, brand: p.brand ?? "", gender: p.gender, category: p.category, sku: p.sku, price: p.price, sale: p.salePrice ?? null,
    status: "active", image: p.images[0] ?? "/logo1.png", stock: 10 - p.sizesOut.length, missing: [],
  }));
  return <div className="container-x py-8"><InventoryManager initial={rows} demo /></div>;
}
