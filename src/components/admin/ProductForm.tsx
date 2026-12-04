"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteProduct, saveProduct } from "@/app/admin/actions";
import { SIZE_LIST, inferBrand, photoName, slugify, validateProduct, type ProductInput } from "@/lib/admin-types";
import { CATEGORY_LABEL, GENDER_LABEL, type Category, type Gender } from "@/lib/products";
import { imageUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/client";
import { photoTarget, toWebp } from "@/lib/image-client";

export default function ProductForm({ initial }: { initial: ProductInput }) {
  const router = useRouter();
  const isNew = !initial.id;
  const [p, setP] = useState<ProductInput>(initial);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setP((s) => ({ ...s, [k]: v }));
  const autoSlug = (name: string, color: string) => (slugTouched ? p.slug : slugify(`${name} ${color}`));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setError("");
    try {
      const supabase = createClient();
      const added: string[] = [];
      const { folder, taken } = await photoTarget(supabase, { brand: inferBrand(p.brand, p.name), gender: p.gender, name: p.name || p.slug, sku: p.sku });
      let n = p.images.length;
      for (const f of Array.from(files)) {
        n += 1;
        const blob = await toWebp(f);
        const file = photoName(n, taken);
        taken.add(file);
        const path = `${folder}/${file}`;
        const { error: e } = await supabase.storage.from("catalog").upload(path, blob, { contentType: "image/webp", upsert: false, cacheControl: "31536000" });
        if (e) throw e;
        added.push(path);
      }
      set("images", [...p.images, ...added]);
    } catch (e) {
      setError(e instanceof Error ? `No se pudo subir la foto: ${e.message}` : "No se pudo subir la foto.");
    }
    setUploading(false);
  };

  const move = (i: number, d: number) => {
    const a = [...p.images];
    const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    set("images", a);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOk("");
    const bad = validateProduct(p);
    if (bad) return setError(bad);
    setSaving(true);
    const r = await saveProduct(p);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    setOk("Guardado.");
    if (isNew && r.id) router.push(`/admin/productos/${r.id}`);
    else router.refresh();
  };

  const remove = async () => {
    if (!p.id || !confirm("¿Eliminar este producto? No se puede deshacer.")) return;
    const r = await deleteProduct(p.id);
    if (r.ok) router.push("/admin");
    else setError(r.error);
  };

  const input = "w-full h-11 rounded-xl border border-line px-3 text-[15px] bg-paper focus:border-ink outline-none";
  const label = "block text-sm font-bold mb-1.5";

  return (
    <form onSubmit={submit} className="max-w-4xl space-y-10">
      <h1 className="text-2xl font-extrabold">{isNew ? "Nuevo producto" : `Editar: ${initial.name}`}</h1>

      <section className="grid sm:grid-cols-2 gap-4" aria-label="Datos del producto">
        <div><label className={label} htmlFor="name">Nombre</label>
          <input id="name" className={input} value={p.name} onChange={(e) => setP((s) => ({ ...s, name: e.target.value, slug: autoSlug(e.target.value, s.color_name) }))} /></div>
        <div><label className={label} htmlFor="sku">Referencia (SKU)</label>
          <input id="sku" className={input} value={p.sku} onChange={(e) => set("sku", e.target.value)} placeholder="DS-012" /></div>
        <div><label className={label} htmlFor="brand">Marca / línea (para filtrar)</label>
          <input id="brand" className={input} value={p.brand} onChange={(e) => set("brand", e.target.value)} placeholder="Deivic" /></div>
        <div><label className={label} htmlFor="color">Color (nombre)</label>
          <input id="color" className={input} value={p.color_name} onChange={(e) => setP((s) => ({ ...s, color_name: e.target.value, color_group: s.color_group || e.target.value.split("/")[0].trim().toLowerCase(), slug: autoSlug(s.name, e.target.value) }))} placeholder="Negro / Blanco" /></div>
        <div className="grid grid-cols-[1fr_72px] gap-3">
          <div><label className={label} htmlFor="cg">Grupo de color (filtro)</label>
            <input id="cg" className={input} value={p.color_group} onChange={(e) => set("color_group", e.target.value.toLowerCase())} placeholder="negro" /></div>
          <div><label className={label} htmlFor="hex">Tono</label>
            <input id="hex" type="color" className="h-11 w-full rounded-xl border border-line bg-paper p-1" value={p.color_hex} onChange={(e) => set("color_hex", e.target.value)} /></div>
        </div>
        <div><label className={label} htmlFor="cat">Estilo</label>
          <select id="cat" className={input} value={p.category} onChange={(e) => set("category", e.target.value as Category)}>
            {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</select></div>
        <div><label className={label} htmlFor="gen">Género</label>
          <select id="gen" className={input} value={p.gender} onChange={(e) => set("gender", e.target.value as Gender)}>
            {(Object.keys(GENDER_LABEL) as Gender[]).map((g) => <option key={g} value={g}>{GENDER_LABEL[g]}</option>)}</select></div>
        <div><label className={label} htmlFor="price">Precio (COP)</label>
          <input id="price" inputMode="numeric" className={input} value={p.price_cop || ""} onChange={(e) => set("price_cop", Number(e.target.value.replace(/\D/g, "")))} placeholder="289000" /></div>
        <div><label className={label} htmlFor="sale">Precio de oferta (opcional)</label>
          <input id="sale" inputMode="numeric" className={input} value={p.sale_price_cop ?? ""} onChange={(e) => { const v = e.target.value.replace(/\D/g, ""); set("sale_price_cop", v ? Number(v) : null); }} /></div>
        <div className="sm:col-span-2"><label className={label} htmlFor="slug">Enlace (slug)</label>
          <input id="slug" className={input} value={p.slug} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} />
          <p className="text-xs text-muted mt-1">Dirección de la página: /t/{p.slug || "…"}</p></div>
        <div className="sm:col-span-2"><label className={label} htmlFor="desc">Descripción</label>
          <textarea id="desc" rows={4} className="w-full rounded-xl border border-line px-3 py-2 text-[15px] bg-paper focus:border-ink outline-none" value={p.description} onChange={(e) => set("description", e.target.value)} /></div>
        <div className="flex flex-wrap gap-6 items-center sm:col-span-2">
          <label className="flex items-center gap-2 font-semibold"><input type="checkbox" className="size-5 accent-black" checked={p.is_new} onChange={(e) => set("is_new", e.target.checked)} />Etiqueta “Nuevo”</label>
          <label className="flex items-center gap-2 font-semibold"><input type="checkbox" className="size-5 accent-black" checked={p.bestseller} onChange={(e) => set("bestseller", e.target.checked)} />Etiqueta “Más vendido”</label>
          <label className="flex items-center gap-2 font-semibold">Estado
            <select className="h-11 rounded-xl border border-line px-3 bg-paper" value={p.status} onChange={(e) => set("status", e.target.value as ProductInput["status"])}>
              <option value="draft">Borrador (no se ve)</option><option value="active">Publicado</option><option value="archived">Archivado</option></select></label>
        </div>
      </section>

      <section aria-labelledby="tallas">
        <h2 id="tallas" className="text-lg font-extrabold">Tallas y stock</h2>
        <p className="text-sm text-muted">Pon las unidades disponibles por talla (COL). Con 0 la talla se muestra agotada.</p>
        <div className="mt-3 grid grid-cols-5 sm:grid-cols-10 gap-2">
          {SIZE_LIST.map((size) => {
            const cur = p.sizes.find((s) => s.size === size)?.stock ?? 0;
            return (
              <label key={size} className="text-center text-sm font-bold">
                {size}
                <input inputMode="numeric" aria-label={`Stock talla ${size}`} className="mt-1 h-11 w-full rounded-lg border border-line text-center font-normal" value={cur}
                  onChange={(e) => {
                    const stock = Number(e.target.value.replace(/\D/g, "")) || 0;
                    setP((s) => ({ ...s, sizes: SIZE_LIST.map((z) => ({ size: z, stock: z === size ? stock : s.sizes.find((x) => x.size === z)?.stock ?? 0 })) }));
                  }} />
              </label>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="fotos">
        <h2 id="fotos" className="text-lg font-extrabold">Fotos</h2>
        <p className="text-sm text-muted">La primera es la principal. Se optimizan automáticamente. Usa fotos propias sin logos de otras marcas.</p>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {p.images.map((path, i) => (
            <div key={path} className="rounded-xl border border-line p-2">
              <div className="relative aspect-square overflow-hidden rounded-lg bg-concrete"><Image src={imageUrl(path)} alt={`Foto ${i + 1}`} fill sizes="200px" className="object-cover" /></div>
              <div className="mt-2 flex justify-between text-sm font-bold">
                <button type="button" onClick={() => move(i, -1)} aria-label="Mover antes" className="px-2 min-h-9">←</button>
                <button type="button" onClick={() => set("images", p.images.filter((_, j) => j !== i))} className="text-danger px-2 min-h-9">Quitar</button>
                <button type="button" onClick={() => move(i, 1)} aria-label="Mover después" className="px-2 min-h-9">→</button>
              </div>
            </div>
          ))}
          <label className="grid place-items-center rounded-xl border-2 border-dashed border-line aspect-square text-sm font-bold cursor-pointer hover:border-ink text-center p-3">
            {uploading ? "Subiendo…" : "+ Subir fotos"}
            <input type="file" accept="image/*" multiple className="sr-only" disabled={uploading} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
          </label>
        </div>
      </section>

      {error && <p role="alert" className="text-danger font-semibold">{error}</p>}
      {ok && <p role="status" className="text-ok font-semibold">{ok}</p>}
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <button className="btn btn-primary" disabled={saving || uploading}>{saving ? "Guardando…" : "Guardar"}</button>
        {!isNew && <button type="button" onClick={remove} className="btn btn-ghost !border-danger !text-danger hover:!bg-danger hover:!text-white">Eliminar</button>}
      </div>
    </form>
  );
}
