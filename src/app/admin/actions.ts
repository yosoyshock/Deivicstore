"use server";
import { revalidatePath, updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isEmail, normalizeEmail, passwordError } from "@/lib/password";
import { inferBrand, missingFields, validateProduct, type ProductInput } from "@/lib/admin-types";

type Result = { ok: true; id?: string } | { ok: false; error: string };

async function admin() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Inicia sesión.");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) throw new Error("Tu cuenta no es administradora.");
  return supabase;
}
const msg = (e: unknown) => (e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : "Error inesperado");

function friendly(e: unknown): string {
  const m = msg(e);
  if (/duplicate key.*sku/i.test(m)) return "Ya existe un producto con esa referencia (SKU).";
  if (/duplicate key.*slug/i.test(m)) return "Ya existe un producto con ese enlace (slug).";
  return m;
}

export async function signIn(email: string, password: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: normalizeEmail(email), password });
  return error ? { ok: false, error: error.message === "Invalid login credentials" ? "Correo o contraseña incorrectos." : error.message } : { ok: true };
}

export async function signUp(email: string, password: string): Promise<Result & { needsConfirm?: boolean }> {
  if (process.env.NEXT_PUBLIC_ADMIN_SIGNUP !== "1") return { ok: false, error: "El registro está cerrado. Pide a un administrador que te cree la cuenta." };
  const mail = normalizeEmail(email);
  if (!isEmail(mail)) return { ok: false, error: "Escribe un correo válido." };
  const weak = passwordError(password, mail);
  if (weak) return { ok: false, error: weak };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email: mail, password });
  if (error) return { ok: false, error: error.message };
  return { ok: true, needsConfirm: !data.session };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

async function writeProduct(supabase: Awaited<ReturnType<typeof admin>>, p: ProductInput): Promise<string> {
  const row = {
    slug: p.slug,
    sku: p.sku.trim(),
    brand: inferBrand(p.brand, p.name),
    name: p.name.trim(),
    category: p.category,
    gender: p.gender,
    color_name: p.color_name.trim(),
    color_group: (p.color_group || p.color_name).trim().toLowerCase(),
    color_hex: p.color_hex,
    price_cop: p.price_cop,
    sale_price_cop: p.sale_price_cop,
    is_new: p.is_new,
    bestseller: p.bestseller,
    description: p.description,
    status: p.status,
  };
  // Si aún no se ejecutó 04-marca.sql, la columna "brand" no existe: se guarda sin ella.
  const missingBrand = (e: { message?: string } | null) => !!e && /brand/i.test(e.message ?? "");
  let id = p.id;
  if (id) {
    let { error } = await supabase.from("products").update(row).eq("id", id);
    if (missingBrand(error)) {
      const { brand: _omit, ...rest } = row;
      void _omit;
      ({ error } = await supabase.from("products").update(rest).eq("id", id));
    }
    if (error) throw error;
  } else {
    let { data, error } = await supabase.from("products").insert(row).select("id").single();
    if (missingBrand(error)) {
      const { brand: _omit, ...rest } = row;
      void _omit;
      ({ data, error } = await supabase.from("products").insert(rest).select("id").single());
    }
    if (error || !data) throw error ?? new Error("No se pudo crear el producto");
    id = data.id as string;
  }
  await supabase.from("product_images").delete().eq("product_id", id);
  if (p.images.length) {
    const { error } = await supabase.from("product_images").insert(p.images.map((path, position) => ({ product_id: id, path, position })));
    if (error) throw error;
  }
  await supabase.from("product_sizes").delete().eq("product_id", id);
  if (p.sizes.length) {
    const { error } = await supabase.from("product_sizes").insert(p.sizes.map((s) => ({ product_id: id, size: s.size, stock: s.stock })));
    if (error) throw error;
  }
  return id as string;
}

export async function saveProduct(p: ProductInput): Promise<Result> {
  try {
    const bad = validateProduct(p);
    if (bad) return { ok: false, error: bad };
    // Para publicar, el ingreso debe estar completo (descripción, precio, tallas, foto...).
    if (p.status === "active") {
      const falta = missingFields(p);
      if (falta.length) return { ok: false, error: `No se puede publicar. Falta: ${falta.join("; ")}.` };
    }
    const supabase = await admin();
    const id = await writeProduct(supabase, p);
    updateTag("catalog");
    revalidatePath("/admin");
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: friendly(e) };
  }
}

export async function deleteProduct(id: string): Promise<Result> {
  try {
    const supabase = await admin();
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;
    updateTag("catalog");
    revalidatePath("/admin");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: friendly(e) };
  }
}

export async function importProducts(rows: ProductInput[]): Promise<{ ok: boolean; results: { sku: string; error?: string }[]; error?: string }> {
  try {
    if (rows.length > 300) return { ok: false, results: [], error: "Máximo 300 productos por importación." };
    const supabase = await admin();
    const results: { sku: string; error?: string }[] = [];
    for (const p of rows) {
      const bad = validateProduct(p);
      if (bad) {
        results.push({ sku: p.sku || p.name, error: bad });
        continue;
      }
      try {
        // Un producto incompleto (p. ej. sin foto) no se publica: queda en borrador y se avisa.
        const { data: existing } = await supabase.from("products").select("id, product_images(path, position)").eq("slug", p.slug).maybeSingle();
        // Si el archivo no trae fotos y el producto ya las tiene, se conservan.
        if (!p.images.length && existing?.product_images?.length) p.images = [...existing.product_images].sort((x, y) => x.position - y.position).map((i) => i.path);
        const falta = p.status === "active" ? missingFields(p) : [];
        await writeProduct(supabase, { ...p, id: existing?.id, status: falta.length ? "draft" : p.status });
        results.push(falta.length ? { sku: p.sku, error: `Guardado como borrador, no se publicó. Falta: ${falta.join("; ")}.` } : { sku: p.sku });
      } catch (e) {
        results.push({ sku: p.sku, error: friendly(e) });
      }
    }
    updateTag("catalog");
    revalidatePath("/admin");
    return { ok: true, results };
  } catch (e) {
    return { ok: false, results: [], error: msg(e) };
  }
}

export async function updateOrder(id: string, status: string, adminNotes: string): Promise<Result> {
  try {
    const supabase = await admin();
    const { error } = await supabase.from("orders").update({ status, admin_notes: adminNotes || null }).eq("id", id);
    if (error) throw error;
    updateTag("catalog"); // el stock puede haber cambiado
    revalidatePath("/admin/pedidos");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: friendly(e) };
  }
}

/* ===== Ajuste de inventario ===== */
type Row = { id: string; slug: string; sku: string; brand: string | null; name: string; category: string; gender: string; color_name: string; color_group: string; color_hex: string; price_cop: number; sale_price_cop: number | null; description: string; is_new: boolean; bestseller: boolean; status: ProductInput["status"]; product_images: { path: string; position: number }[]; product_sizes: { size: number; stock: number }[] };
const SELECT = "id, slug, sku, brand, name, category, gender, color_name, color_group, color_hex, price_cop, sale_price_cop, description, is_new, bestseller, status, product_images(path, position), product_sizes(size, stock)";
const rowToInput = (r: Row) => ({
  id: r.id, slug: r.slug, sku: r.sku, brand: r.brand ?? "", name: r.name, category: r.category, gender: r.gender,
  color_name: r.color_name, color_group: r.color_group, color_hex: r.color_hex, price_cop: Number(r.price_cop),
  sale_price_cop: r.sale_price_cop === null ? null : Number(r.sale_price_cop), is_new: r.is_new, bestseller: r.bestseller,
  description: r.description ?? "", status: r.status, images: [...r.product_images].sort((a, b) => a.position - b.position).map((i) => i.path),
  sizes: r.product_sizes.map((s) => ({ size: Number(s.size), stock: s.stock })),
});

const cleanIds = (ids: string[]) => Array.from(new Set(ids.filter((x) => /^[0-9a-f-]{36}$/i.test(x)))).slice(0, 200);

/** Cambia el estado de varios productos. "archived" = ya no hay: sale de la tienda en el acto. */
export async function setProductsStatus(ids: string[], status: "active" | "draft" | "archived"): Promise<Result & { changed?: number }> {
  try {
    const list = cleanIds(ids);
    if (!list.length) return { ok: false, error: "No hay productos seleccionados." };
    const supabase = await admin();
    let target = list;
    if (status === "active") {
      // Solo se publican los que tienen el ingreso completo.
      const { data, error } = await supabase.from("products").select(SELECT).in("id", list);
      if (error) throw error;
      const rows = (data ?? []) as unknown as Row[];
      target = rows.filter((r) => missingFields(rowToInput(r)).length === 0).map((r) => r.id);
      if (!target.length) return { ok: false, error: "Esos productos tienen datos incompletos (descripción, foto, tallas o precio). Complétalos antes de publicar." };
    }
    const { error } = await supabase.from("products").update({ status }).in("id", target);
    if (error) throw error;
    updateTag("catalog");
    revalidatePath("/admin/inventario");
    return { ok: true, changed: target.length };
  } catch (e) {
    return { ok: false, error: friendly(e) };
  }
}

/** Borra para siempre productos que ya están archivados, junto con sus fotos de Storage. */
export async function purgeArchived(ids: string[]): Promise<Result & { changed?: number }> {
  try {
    const list = cleanIds(ids);
    if (!list.length) return { ok: false, error: "No hay productos seleccionados." };
    const supabase = await admin();
    const { data, error: e1 } = await supabase.from("products").select("id, product_images(path)").in("id", list).eq("status", "archived");
    if (e1) throw e1;
    const found = (data ?? []) as { id: string; product_images: { path: string }[] }[];
    if (!found.length) return { ok: false, error: "Solo se pueden borrar para siempre los productos que ya fueron quitados." };
    const paths = found.flatMap((r) => r.product_images.map((i) => i.path)).filter((p) => !/^https?:\/\//.test(p) && !p.startsWith("/"));
    const { error } = await supabase.from("products").delete().in("id", found.map((r) => r.id));
    if (error) throw error;
    if (paths.length) await supabase.storage.from("catalog").remove(paths);
    updateTag("catalog");
    revalidatePath("/admin/inventario");
    return { ok: true, changed: found.length };
  } catch (e) {
    return { ok: false, error: friendly(e) };
  }
}

/* ===== Limpieza de archivos ===== */
type Obj = { path: string; size: number };

/** Recorre toda la carpeta "catalog" de Storage (marca/género/slug/archivo) y devuelve los archivos. */
async function listAllFiles(supabase: Awaited<ReturnType<typeof admin>>, prefix = "", depth = 0): Promise<Obj[]> {
  if (depth > 5) return [];
  const out: Obj[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage.from("catalog").list(prefix, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw error;
    if (!data?.length) break;
    for (const it of data) {
      const full = prefix ? `${prefix}/${it.name}` : it.name;
      // Las carpetas vienen sin id; los archivos traen id y metadatos.
      if (it.id) out.push({ path: full, size: Number((it.metadata as { size?: number } | null)?.size ?? 0) });
      else out.push(...(await listAllFiles(supabase, full, depth + 1)));
    }
    if (data.length < 1000) break;
  }
  return out;
}

async function findOrphans(supabase: Awaited<ReturnType<typeof admin>>): Promise<Obj[]> {
  const { data, error } = await supabase.from("product_images").select("path").limit(50000);
  if (error) throw error;
  const used = new Set((data ?? []).map((r: { path: string }) => r.path));
  return (await listAllFiles(supabase)).filter((f) => !used.has(f.path));
}

/** Cuenta los archivos de Storage que ningún producto usa (no borra nada). */
export async function scanOrphanFiles(): Promise<Result & { count?: number; bytes?: number; sample?: string[] }> {
  try {
    const orphans = await findOrphans(await admin());
    return { ok: true, count: orphans.length, bytes: orphans.reduce((n, o) => n + o.size, 0), sample: orphans.slice(0, 5).map((o) => o.path) };
  } catch (e) {
    return { ok: false, error: friendly(e) };
  }
}

/** Borra los archivos que ningún producto usa. Vuelve a calcular la lista en el servidor; nunca borra lo que está en uso. */
export async function deleteOrphanFiles(): Promise<Result & { count?: number }> {
  try {
    const supabase = await admin();
    const orphans = await findOrphans(supabase);
    for (let i = 0; i < orphans.length; i += 100) {
      const { error } = await supabase.storage.from("catalog").remove(orphans.slice(i, i + 100).map((o) => o.path));
      if (error) throw error;
    }
    return { ok: true, count: orphans.length };
  } catch (e) {
    return { ok: false, error: friendly(e) };
  }
}
