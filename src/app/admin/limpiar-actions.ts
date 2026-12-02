"use server";
import fs from "node:fs";
import path from "node:path";
import { revalidatePath, updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true; deleted: number; localFolders: number; storageFiles: number } | { ok: false; error: string };

const isLocal = (p: string) => p.startsWith("/catalogo/");
const isStorage = (p: string) => !/^https?:\/\//.test(p) && !p.startsWith("/");

/**
 * Borra de verdad los productos elegidos: la fila en Supabase (con sus tallas y fotos), los archivos de Storage
 * y, solo en tu computador (desarrollo), la carpeta de fotos de public/catalogo/<marca>/<genero>/<producto>.
 */
export async function removeProducts(ids: string[]): Promise<Result> {
  try {
    const list = Array.from(new Set(ids.filter((x) => /^[0-9a-f-]{36}$/i.test(x)))).slice(0, 100);
    if (!list.length) return { ok: false, error: "No hay productos marcados." };

    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return { ok: false, error: "Inicia sesión." };
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (!isAdmin) return { ok: false, error: "Tu cuenta no es administradora." };

    const { data, error: e1 } = await supabase.from("products").select("id, product_images(path)").in("id", list);
    if (e1) throw e1;
    const found = (data ?? []) as { id: string; product_images: { path: string }[] }[];
    if (!found.length) return { ok: false, error: "Esos productos ya no existen." };
    const paths = found.flatMap((r) => r.product_images.map((i) => i.path));

    const { error } = await supabase.from("products").delete().in("id", found.map((r) => r.id));
    if (error) throw error;

    const storage = paths.filter(isStorage);
    if (storage.length) await supabase.storage.from("catalog").remove(storage);

    // Carpetas locales: solo en desarrollo y solo dentro de public/catalogo/<marca>/<genero>/<producto>.
    let localFolders = 0;
    if (process.env.NODE_ENV !== "production") {
      const base = path.resolve(process.cwd(), "public", "catalogo");
      const folders = new Set(paths.filter(isLocal).map((p) => path.posix.dirname(p.replace(/^\/catalogo\//, ""))));
      for (const rel of folders) {
        if (rel.split("/").length !== 3 || rel.includes("..")) continue;
        const target = path.resolve(base, rel);
        if (!target.startsWith(base + path.sep)) continue;
        try {
          fs.rmSync(target, { recursive: true, force: true });
          localFolders += 1;
        } catch {
          /* si no se puede borrar la carpeta, el producto igual ya salió de la base de datos */
        }
      }
    }

    updateTag("catalog");
    revalidatePath("/admin/inventario");
    revalidatePath("/admin/limpiar");
    return { ok: true, deleted: found.length, localFolders, storageFiles: storage.length };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Error inesperado" };
  }
}
