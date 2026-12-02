import { notFound } from "next/navigation";
import InventoryForm from "@/components/admin/InventoryForm";
import { loadLocalCatalog } from "@/lib/catalogo-local";

export default function VistaPreviaNuevo() {
  if (process.env.CATALOGO_LOCAL !== "1" || process.env.VERCEL) notFound();
  const brands = Array.from(new Set(loadLocalCatalog().map((p) => p.brand ?? "").filter(Boolean))).sort();
  return <div className="container-x py-8"><InventoryForm brands={brands} demo /></div>;
}
