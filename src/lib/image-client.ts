import type { SupabaseClient } from "@supabase/supabase-js";
import { photoFolder, slugify } from "./admin-types";

/**
 * Carpeta donde van las fotos de un producto: catalogo/<marca>/<género>/<modelo>.
 * Si esa carpeta ya la usa OTRO producto (otro SKU con el mismo nombre), se separa añadiendo el SKU.
 * Devuelve también los archivos que ya hay dentro, para no pisarlos (ver photoName).
 */
export async function photoTarget(supabase: SupabaseClient, p: { brand: string; gender: string; name: string; sku: string }) {
  let folder = photoFolder({ brand: p.brand, gender: p.gender, slug: slugify(p.name) });
  const { data: used } = await supabase.from("product_images").select("products(sku)").like("path", `${folder}/%`).limit(50);
  const owners = (used ?? []).map((u) => (u.products as unknown as { sku?: string } | null)?.sku).filter(Boolean);
  if (owners.some((s) => s !== p.sku)) folder = `${folder}-${slugify(p.sku)}`;
  const { data: files } = await supabase.storage.from("catalog").list(folder, { limit: 1000 });
  return { folder, taken: new Set((files ?? []).map((f) => f.name)) };
}

/** Reduce y convierte una foto a webp en el navegador antes de subirla (lado mayor máx. 1400px). */
export async function toWebp(file: File, max = 1400): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("No se pudo procesar la imagen"))), "image/webp", 0.85));
}
