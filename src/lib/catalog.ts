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

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Catálogo público: lee los productos publicados de Supabase por páginas (Supabase corta cada consulta en 1.000 filas).
 * Cada página se reintenta; si sigue fallando se LANZA el error en vez de devolver un catálogo vacío:
 * así "use cache" no guarda un catálogo vacío durante minutos (eso daba 404 y fotos que no salían al azar).
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife("hours"); // el Panel invalida con updateTag("catalog") al cambiar algo
  cacheTag("catalog");

  // Solo en local: CATALOGO_LOCAL=1 muestra únicamente el catálogo de referencia (web/CATALOGO.md).
  if (process.env.CATALOGO_LOCAL === "1") return { products: loadLocalCatalog().filter(hasPhoto), source: "ejemplo" };

  if (!supabaseConfigured) return { products: [], source: "ejemplo" };
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  // Las páginas se piden de 2 en 2 (6 a la vez hacía que Supabase cortara por tiempo). Cada página se reintenta.
  const PAGE = 250, WAVE = 2, data: ProductRow[] = [];
  const leer = async (from: number): Promise<ProductRow[]> => {
    let fallo: unknown = null;
    for (let intento = 0; intento < 4; intento++) {
      if (intento) await esperar(400 * 2 ** intento);
      const r = await supabase
        .from("products")
        .select("*, product_images(path, position), product_sizes(size, stock)")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, from + PAGE - 1);
      if (!r.error) return r.data as ProductRow[];
      fallo = r.error;
    }
    throw new Error(`No se pudo leer el catálogo: ${(fallo as { message?: string } | null)?.message ?? "error"}`);
  };
  for (let from = 0; ; from += PAGE * WAVE) {
    const tanda = await Promise.all(Array.from({ length: WAVE }, (_, i) => leer(from + i * PAGE)));
    for (const p of tanda) data.push(...p);
    if (tanda[WAVE - 1].length < PAGE) break;
  }  return { products: data.map(mapRow).filter(hasPhoto), source: "supabase" };
}

const SELECT = "*, product_images(path, position), product_sizes(size, stock)";

async function conReintentos<T>(fn: () => PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T | null> {
  let fallo = "";
  for (let intento = 0; intento < 4; intento++) {
    if (intento) await esperar(400 * 2 ** intento);
    const r = await fn();
    if (!r.error) return r.data;
    fallo = r.error.message;
  }
  throw new Error(`No se pudo leer el catálogo: ${fallo}`); // se lanza para que "use cache" no guarde un resultado vacío
}

/** Un producto por slug sin leer todo el catálogo (la ficha tardaba 7–12 s en frío). */
export async function getProduct(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (process.env.CATALOGO_LOCAL === "1") return (await getCatalog()).products.find((p) => p.slug === slug) ?? null;
  if (!supabaseConfigured) return null;
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const row = await conReintentos<ProductRow | null>(() => supabase.from("products").select(SELECT).eq("slug", slug).eq("status", "active").maybeSingle() as never);
  const p = row ? mapRow(row) : null;
  return p && hasPhoto(p) ? p : null;
}

/** Hasta 4 productos parecidos (misma categoría o género), los más nuevos primero. */
export async function getRelated(p: Pick<Product, "slug" | "category" | "gender">): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (process.env.CATALOGO_LOCAL === "1") return (await getCatalog()).products.filter((x) => x.slug !== p.slug && (x.category === p.category || x.gender === p.gender)).slice(0, 4);
  if (!supabaseConfigured) return [];
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const rows = await conReintentos<ProductRow[]>(() => supabase.from("products").select(SELECT).eq("status", "active").neq("slug", p.slug)
    .or(`category.eq.${p.category},gender.eq.${p.gender}`).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(12) as never);
  return (rows ?? []).map(mapRow).filter(hasPhoto).slice(0, 4);
}

/** Productos por lista de slugs (carrito y favoritos). */
export async function getProductsBySlugs(slugs: string[]): Promise<{ products: Product[]; source: CatalogSource }> {
  if (process.env.CATALOGO_LOCAL === "1" || !supabaseConfigured) {
    const { products, source } = await getCatalog();
    return { products: products.filter((p) => slugs.includes(p.slug)), source };
  }
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const rows = await conReintentos<ProductRow[]>(() => supabase.from("products").select(SELECT).eq("status", "active").in("slug", slugs) as never);
  return { products: (rows ?? []).map(mapRow).filter(hasPhoto), source: "supabase" };
}