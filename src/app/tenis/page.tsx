import type { Metadata } from "next";
import { Suspense } from "react";
import Catalog from "@/components/Catalog";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = { title: "Todos los tenis" };

async function CatalogFromQuery({ searchParams }: { searchParams: PageProps<"/tenis">["searchParams"] }) {
  const sp = await searchParams;
  // Solo lo que usa la tarjeta del listado (sin descripción y con 2 fotos): el listado completo viaja al navegador para filtrar sin recargar.
  const products = (await getCatalog()).products.map((p) => ({ ...p, id: undefined, status: undefined, sku: "", description: "", images: p.images.slice(0, 2) }));
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return <Catalog key={JSON.stringify(sp)} initial={{ cat: one(sp.cat), q: one(sp.q), oferta: one(sp.oferta) === "1" }} products={products} />;
}

export default function TenisPage({ searchParams }: PageProps<"/tenis">) {
  return (
    <Suspense fallback={<div className="container-x py-16" aria-busy="true">Cargando tenis…</div>}>
      <CatalogFromQuery searchParams={searchParams} />
    </Suspense>
  );
}
