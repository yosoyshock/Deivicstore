import { getCatalog } from "@/lib/catalog";

/** Productos por slug (carrito y favoritos del cliente). Devuelve solo los pedidos, máximo 60. */
export async function GET(req: Request) {
  const slugs = new Set((new URL(req.url).searchParams.get("slugs") ?? "").split(",").filter(Boolean).slice(0, 60));
  const { products, source } = await getCatalog();
  return Response.json({ products: products.filter((p) => slugs.has(p.slug)), source });
}
