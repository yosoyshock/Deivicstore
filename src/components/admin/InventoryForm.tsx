"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { saveProduct } from "@/app/admin/actions";
import { SIZE_LIST, completeness, inferBrand, photoName, slugify, type ProductInput } from "@/lib/admin-types";
import { suggestSku } from "@/lib/sku";
import { photoTarget, toWebp } from "@/lib/image-client";
import { CATEGORY_LABEL, GENDER_LABEL, type Category, type Gender } from "@/lib/products";
import { createClient } from "@/lib/supabase/client";
import { imageUrl } from "@/lib/supabase/env";

type Draft = Omit<ProductInput, "gender" | "category"> & { gender: Gender | ""; category: Category | "" };

const blank = (): Draft => ({
  slug: "", sku: "", brand: "", name: "", category: "", gender: "", color_name: "", color_group: "", color_hex: "#999999",
  price_cop: 0, sale_price_cop: null, is_new: true, bestseller: false, description: "", status: "active", images: [],
  sizes: SIZE_LIST.map((size) => ({ size, stock: 0 })),
});

/**
 * Ingreso de una referencia nueva. No deja subir la foto ni guardar hasta que todos los datos estén completos
 * (nombre, marca, género, estilo, color, descripción, precio, referencia y tallas con unidades).
 */
export default function InventoryForm({ brands, skus = [], demo = false }: { brands: string[]; skus?: string[]; demo?: boolean }) {
  const router = useRouter();
  const [raw, setRaw] = useState<Draft>(blank);
  const [skuEdit, setSkuEdit] = useState<string | null>(null); // null = referencia automática
  const [publish, setPublish] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  // Marca, referencia, enlace y color se calculan solos a partir de lo que ya escribiste.
  const brand = useMemo(() => inferBrand(raw.brand, raw.name, brands), [raw.brand, raw.name, brands]);
  const autoSku = useMemo(() => suggestSku(brand, raw.name, raw.gender, skus), [brand, raw.name, raw.gender, skus]);
  const sku = skuEdit ?? autoSku;
  const p: Draft = useMemo(() => {
    const first = raw.color_name.split("/")[0].trim().toLowerCase();
    const named = brand && slugify(raw.name).startsWith(slugify(brand)) ? raw.name : `${brand} ${raw.name}`;
    return { ...raw, brand, sku, slug: slugify(`${named} ${raw.color_name} ${sku}`), color_group: first };
  }, [raw, brand, sku]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setRaw((s) => ({ ...s, [k]: v }));
  const change = (patch: Partial<Draft>) => setRaw((s) => ({ ...s, ...patch }));
  const brandDetected = inferBrand("", raw.name, brands) !== "";
  const setAllSizes = (n: number) => setRaw((s) => ({ ...s, sizes: s.sizes.map((z) => ({ ...z, stock: n })) }));

  const checks = useMemo(() => completeness(p, { stock: true }), [p]);
  const dataOk = checks.filter((c) => c.key !== "photo").every((c) => c.ok);
  const allOk = checks.every((c) => c.ok);
  const missing = checks.filter((c) => !c.ok).length;

  const upload = async (files: FileList | null) => {
    if (!files?.length || !dataOk) return;
    setUploading(true);
    setError("");
    try {
      const supabase = demo ? null : createClient();
      const added: string[] = [];
      let n = raw.images.length;
      const target = supabase ? await photoTarget(supabase, { brand: p.brand, gender: p.gender, name: p.name, sku: p.sku }) : null;
      for (const f of Array.from(files)) {
        n += 1;
        if (!supabase || !target) { added.push(URL.createObjectURL(f)); continue; } // vista previa: la foto solo vive en pantalla
        const blob = await toWebp(f);
        const file = photoName(n, target.taken);
        target.taken.add(file);
        const path = `${target.folder}/${file}`;
        const { error: e } = await supabase.storage.from("catalog").upload(path, blob, { contentType: "image/webp", upsert: false, cacheControl: "31536000" });
        if (e) throw e;
        added.push(path);
      }
      set("images", [...raw.images, ...added]);
    } catch (e) {
      setError(e instanceof Error ? `No se pudo subir la foto: ${e.message}` : "No se pudo subir la foto.");
    }
    setUploading(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!allOk) return setError("Faltan datos. Revisa la lista de requisitos.");
    setSaving(true);
    if (demo) {
      setSaving(false);
      setSaved(true);
      return;
    }
    const gender = raw.gender as Gender;
    const r = await saveProduct({ ...p, gender, category: raw.category as Category, color_name: raw.color_name.trim() || GENDER_LABEL[gender], color_group: p.color_group || gender, status: publish ? "active" : "draft" });
    setSaving(false);
    if (!r.ok) return setError(r.error);
    router.push("/admin/inventario");
    router.refresh();
  };

  const input = "w-full h-11 rounded-xl border border-line px-3 text-[15px] bg-paper focus:border-ink outline-none";
  const label = "block text-sm font-bold mb-1.5";

  return (
    <form onSubmit={submit} className="max-w-4xl space-y-10">
      <div>
        <h1 className="text-2xl font-extrabold">Agregar referencia</h1>
        <p className="mt-2 text-sm text-muted">Escribe el nombre completo, elige género y estilo, pon el precio y las tallas. La marca y la referencia se arman solas. El color, la oferta y la descripción son opcionales. La foto se habilita cuando lo demás está completo.</p>
        {demo && <p className="mt-3 rounded-xl bg-concrete px-4 py-3 text-sm font-semibold">Vista previa local: no se guarda nada.</p>}
      </div>

      <section className="grid sm:grid-cols-2 gap-4" aria-label="Datos de la referencia">
        <div className="sm:col-span-2"><label className={label} htmlFor="name">Nombre completo (con la marca)</label>
          <input id="name" className={input} value={raw.name} onChange={(e) => change({ name: e.target.value })} placeholder="Nike Dunk Low Panda" autoComplete="off" />
          <p className="mt-1.5 text-sm text-muted">
            {brand ? <>Marca: <strong className="text-ink">{brand}</strong>{brandDetected ? " (tomada del nombre)" : ""}</> : raw.name.trim() ? "No reconocí la marca en el nombre: escríbela abajo." : "La marca se toma del nombre."}
          </p></div>
        {!brandDetected && raw.name.trim() !== "" && (
          <div className="sm:col-span-2"><label className={label} htmlFor="brand">Marca</label>
            <input id="brand" list="brands" className={input} value={raw.brand} onChange={(e) => change({ brand: e.target.value })} placeholder="Marca nueva" autoComplete="off" />
            <datalist id="brands">{brands.map((b) => <option key={b} value={b} />)}</datalist></div>
        )}
        <div><label className={label} htmlFor="gen">Género</label>
          <select id="gen" className={input} value={raw.gender} onChange={(e) => change({ gender: e.target.value as Gender })}>
            <option value="">Elige…</option>{(Object.keys(GENDER_LABEL) as Gender[]).map((g) => <option key={g} value={g}>{GENDER_LABEL[g]}</option>)}</select></div>
        <div><label className={label} htmlFor="cat">Estilo</label>
          <select id="cat" className={input} value={raw.category} onChange={(e) => change({ category: e.target.value as Category })}>
            <option value="">Elige…</option>{(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</select></div>
        <div><label className={label} htmlFor="price">Precio (COP)</label>
          <input id="price" inputMode="numeric" className={input} value={raw.price_cop || ""} onChange={(e) => set("price_cop", Number(e.target.value.replace(/\D/g, "")))} placeholder="189000" /></div>
        <div className="flex items-end"><p className="text-sm text-muted pb-3">
          Referencia: <strong className="text-ink font-mono">{sku || "se arma al elegir nombre y género"}</strong>
          {sku && skuEdit === null && <button type="button" className="ml-2 underline underline-offset-4 font-bold text-ink" onClick={() => setSkuEdit(sku)}>Cambiar</button>}
          {skuEdit !== null && <button type="button" className="ml-2 underline underline-offset-4 font-bold text-ink" onClick={() => setSkuEdit(null)}>Automática</button>}
        </p></div>
        {skuEdit !== null && (
          <div className="sm:col-span-2"><label className={label} htmlFor="sku">Referencia (SKU)</label>
            <input id="sku" className={`${input} font-mono`} value={skuEdit} onChange={(e) => setSkuEdit(e.target.value.toUpperCase().replace(/\s/g, ""))} /></div>
        )}
        <details className="sm:col-span-2 rounded-2xl bg-concrete p-4">
          <summary className="cursor-pointer font-bold">Más opciones (color, oferta, descripción)</summary>
          <div className="mt-4 grid sm:grid-cols-2 gap-4">
            <div><label className={label} htmlFor="color">Color</label>
              <input id="color" className={input} value={raw.color_name} onChange={(e) => change({ color_name: e.target.value })} placeholder="Blanco / Negro" /></div>
            <div><label className={label} htmlFor="sale">Precio de oferta</label>
              <input id="sale" inputMode="numeric" className={input} value={raw.sale_price_cop ?? ""} onChange={(e) => { const v = e.target.value.replace(/\D/g, ""); set("sale_price_cop", v ? Number(v) : null); }} /></div>
            <div className="sm:col-span-2"><label className={label} htmlFor="desc">Descripción</label>
              <textarea id="desc" rows={4} className="w-full rounded-xl border border-line px-3 py-2 text-[15px] bg-paper focus:border-ink outline-none" value={raw.description} onChange={(e) => set("description", e.target.value)} placeholder="Materiales, ajuste, detalles del modelo y cuidado." /></div>
          </div>
        </details>
      </section>

      <section aria-labelledby="tallas">
        <h2 id="tallas" className="text-lg font-extrabold">Tallas y unidades</h2>
        <p className="text-sm text-muted">Unidades por talla (COL). Pon al menos una talla con 1 o más.</p>
        <div className="mt-2 flex gap-2 text-sm"><button type="button" className="btn btn-ghost !min-h-9 !px-4" onClick={() => setAllSizes(1)}>1 en todas</button><button type="button" className="btn btn-ghost !min-h-9 !px-4" onClick={() => setAllSizes(0)}>Limpiar</button></div>
        <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
          {SIZE_LIST.map((size) => (
            <label key={size} className="text-center text-sm font-bold">{size}
              <input inputMode="numeric" aria-label={`Unidades talla ${size}`} className="mt-1 h-11 w-full rounded-lg border border-line text-center font-normal"
                value={raw.sizes.find((s) => s.size === size)?.stock ?? 0}
                onChange={(e) => { const stock = Number(e.target.value.replace(/\D/g, "")) || 0; setRaw((s) => ({ ...s, sizes: s.sizes.map((z) => (z.size === size ? { ...z, stock } : z)) })); }} />
            </label>
          ))}
        </div>
      </section>

      <section aria-labelledby="foto">
        <h2 id="foto" className="text-lg font-extrabold">Foto</h2>
        {raw.images.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-3">
            {raw.images.map((path, i) => (
              <li key={path} className="relative size-28 overflow-hidden rounded-xl bg-concrete">
                {path.startsWith("blob:")
                  // eslint-disable-next-line @next/next/no-img-element -- vista previa local de una foto recién elegida
                  ? <img src={path} alt={`Foto ${i + 1}`} className="absolute inset-0 size-full object-cover" />
                  : <Image src={imageUrl(path)} alt={`Foto ${i + 1}`} fill sizes="112px" className="object-cover" />}
                <button type="button" onClick={() => set("images", raw.images.filter((x) => x !== path))} aria-label={`Quitar foto ${i + 1}`} className="absolute right-1 top-1 size-8 rounded-full bg-white/90 text-lg leading-none">×</button>
              </li>
            ))}
          </ul>
        )}
        <label className={`btn btn-ghost mt-3 ${dataOk && !uploading ? "cursor-pointer" : "opacity-45 cursor-not-allowed"}`}>
          {uploading ? "Subiendo…" : "+ Subir foto"}
          <input type="file" accept="image/*" multiple className="sr-only" disabled={!dataOk || uploading} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
        </label>
        {!dataOk && <p className="mt-2 text-sm text-danger font-semibold">Completa los datos de arriba para poder subir la foto.</p>}
      </section>

      <section aria-labelledby="req" className="rounded-2xl bg-concrete p-5">
        <h2 id="req" className="font-extrabold">Requisitos {missing === 0 ? "· completos" : `· faltan ${missing}`}</h2>
        <ul className="mt-3 space-y-1.5 text-sm" aria-live="polite">
          {checks.map((c) => (
            <li key={c.key} className={c.ok ? "text-ink" : "text-muted"}><span aria-hidden className="inline-block w-5 font-bold">{c.ok ? "✓" : "○"}</span>{c.label}<span className="sr-only">{c.ok ? ", cumplido" : ", falta"}</span></li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap items-center gap-5">
        <label className="flex items-center gap-2 font-semibold"><input type="checkbox" className="size-5 accent-black" checked={publish} onChange={(e) => setPublish(e.target.checked)} />Publicar en la tienda al guardar</label>
        <button className="btn btn-primary" disabled={!allOk || saving || uploading}>{saving ? "Guardando…" : "Guardar referencia"}</button>
      </div>
      {error && <p role="alert" className="text-danger font-semibold">{error}</p>}
      {saved && <p role="status" className="rounded-xl bg-concrete px-4 py-3 font-semibold">Listo (vista previa): así quedaría guardada la referencia “{p.brand} {p.name}”.</p>}
    </form>
  );
}
