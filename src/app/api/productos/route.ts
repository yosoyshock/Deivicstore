import { getProductsBySlugs } from "@/lib/catalog";

/** Productos por slug (carrito y favoritos del cliente). Consulta solo esos slugs, máximo 60. */
export async function GET(req: Request) {
  const slugs = Array.from(new Set((new URL(req.url).searchParams.get("slugs") ?? "").split(",").filter(Boolean))).slice(0, 60);
  if (!slugs.length) return Response.json({ products: [], source: "supabase" });
  return Response.json(await getProductsBySlugs(slugs));
}