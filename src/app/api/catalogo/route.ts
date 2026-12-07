import { getCatalog } from "@/lib/catalog";

/** Catálogo reducido para el listado /tenis: solo lo que usa la tarjeta (sin descripción ni SKU, 2 fotos). El CDN lo guarda unos minutos. */
export async function GET() {
  const { products } = await getCatalog();
  const slim = products.map((p) => ({ ...p, id: undefined, status: undefined, sku: "", description: "", images: p.images.slice(0, 2) }));
  return Response.json({ products: slim }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } });
}
