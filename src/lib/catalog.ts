import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { SIZES, type Category, type Gender, type Product } from "./products";
import { loadLocalCatalog } from "./catalogo-local";
import { SUPABASE_KEY, SUPABASE_URL, imageUrl, supabaseConfigured } from "./supabase/env";

export type CatalogSource = "supabase" | "ejemplo";
export type Catalog = { products: Product[]; source: CatalogSource };

export type ProductRow = {
  id: string;
  slug: string;
  sku: string;
  brand?: string | null;
  name: string;
  category: Category;
  gender: Gender;
  color_name: string;
  color_group: string;
  color_hex: string;
  price_cop: number;
  sale_price_cop: number | null;
  is_new: boolean;
  bestseller: boolean;
  description: string;
  status: "draft" | "active" | "archived";
  product_images?: { path: string; position: number }[];
  product_sizes?: { size: number; stock: number }[];
};

/** Solo se muestran en la tienda los productos con al menos una foto real. */
const hasPhoto = (p: Product) => p.images.length > 0;

export function mapRow(r: ProductRow): Product {
  const images = [...(r.product_images ?? [])].sort((a, b) => a.position - b.position).map((i) => imageUrl(i.path));
  const stock = new Map((r.product_sizes ?? []).map((s) => [Number(s.size), s.stock]));
  return {
    id: r.id,
    status: r.status,
    slug: r.slug,
    sku: r.sku,
    brand: r.brand?.trim() || undefined,
    name: r.name,
    category: r.category,
    gender: r.gender,
    colorName: r.color_name,
    colorGroup: r.color_group,
    colorHex: r.color_hex,
    price: Number(r.price_cop),
    salePrice: r.sale_price_cop ? Number(r.sale_price_cop) : undefined,
    isNew: r.is_new,
    bestseller: r.bestseller,
    images, // sin foto => queda vacío y la tienda no lo muestra (nunca se pone el logo como foto de producto)
    description: r.description,
    sizesOut: SIZES.filter((s) => (stock.get(s) ?? 0) <= 0),
  };
}

/** Catálogo público: lee los productos publicados de Supabase. Si no está configurado o falla, la tienda queda vacía (no hay datos de ejemplo). */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  // Solo en local: CATALOGO_LOCAL=1 muestra únicamente el catálogo de referencia (web/CATALOGO.md).
  if (process.env.CATALOGO_LOCAL === "1") return { products: loadLocalCatalog().filter(hasPhoto), source: "ejemplo" };

  if (!supabaseConfigured) return { products: [], source: "ejemplo" };
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
    // Supabase devuelve como máximo 1.000 filas por consulta: se lee por páginas para traer TODO el catálogo.
    const PAGE = 500, data: ProductRow[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data: page, error } = await supabase
        .from("products")
        .select("*, product_images(path, position), product_sizes(size, stock)")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, from + PAGE - 1);
      if (error) throw error;
      data.push(...(page as ProductRow[]));
      if (!page || page.length < PAGE) break;
    }
    return { products: data.map(mapRow).filter(hasPhoto), source: "supabase" };
  } catch {
    return { products: [], source: "ejemplo" };
  }
}
