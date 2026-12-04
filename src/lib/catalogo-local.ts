import fs from "node:fs";
import path from "node:path";
import data from "@/data/catalogo-local.json";
import { SIZES, type Category, type Gender, type Product } from "./products";

/**
 * Catálogo local: lee src/data/catalogo-local.json y las fotos de public/catalogo/<marca>/<genero>/<slug>/.
 * Las fotos de una carpeta son TODAS las imágenes que haya dentro, en orden de nombre (1, 2, 3...).
 * Para reemplazar una foto basta con poner la tuya en esa carpeta; no hay que tocar código.
 * Se activa con CATALOGO_LOCAL=1 en web/.env.local.
 * SOLO BORRADOR LOCAL: public/catalogo no se despliega (web/.vercelignore). Lo publicado vive en Supabase
 * (tablas + bucket "catalog") y se sube por Panel > Importar. Ver LEEME.md en la raíz.
 */
type Row = (typeof data.productos)[number];

const IMG = /\.(jpe?g|png|webp|avif)$/i;
export const brandSlug = (b: string) =>
  b.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const photoFolder = (r: { marca: string; genero: string; slug: string }) => `${brandSlug(r.marca)}/${r.genero}/${r.slug}`;

function photosOf(r: Row): string[] {
  const rel = photoFolder(r);
  const dir = path.join(process.cwd(), "public", "catalogo", rel);
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => IMG.test(f))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((f) => `/catalogo/${rel}/${f}`);
  } catch {
    return [];
  }
}

const GENDER_TEXT: Record<string, string> = { hombre: "Hombre", mujer: "Mujer", unisex: "Unisex" };

export function loadLocalCatalog(): Product[] {
  return data.productos.map((r) => {
    const images = photosOf(r);
    return {
      slug: r.slug,
      sku: r.sku,
      brand: r.marca,
      name: r.nombre,
      category: r.categoria as Category,
      gender: r.genero as Gender,
      colorName: GENDER_TEXT[r.genero] ?? "Unisex",
      colorGroup: "varios",
      colorHex: "#cfcfcc",
      price: r.precio,
      salePrice: r.precioOferta ?? undefined,
      isNew: r.nuevo,
      bestseller: r.masVendido,
      images,
      description: r.descripcion,
      sizesOut: SIZES.filter((s) => !(r.tallas as number[]).includes(s) || (r.tallasAgotadas as number[]).includes(s)),
    };
  });
}
