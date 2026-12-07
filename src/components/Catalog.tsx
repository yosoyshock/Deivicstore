"use client";
import { useEffect, useMemo, useState } from "react";
import { CATEGORY_LABEL, GENDER_LABEL, SIZES, finalPrice, type Category, type Gender, type Product } from "@/lib/products";
import { cop } from "@/lib/config";
import ProductCard from "./ProductCard";

type Sort = "destacados" | "nuevo" | "precio-asc" | "precio-desc";
const PRICE_BANDS = [
  { id: "0-250", label: "Hasta $250.000", min: 0, max: 250000 },
  { id: "250-320", label: "$250.000 – $320.000", min: 250000, max: 320000 },
  { id: "320-999", label: "Más de $320.000", min: 320000, max: Infinity },
];

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={title} className="border-b border-line py-4">
      <h3 className="font-bold text-[15px] mb-2">{title}</h3>
      {children}
    </div>
  );
}

const SIN_PRODUCTOS: Product[] = [];

export default function Catalog({ initial }: { initial: { cat?: string; q?: string; oferta?: boolean } }) {
  // El listado se baja aparte (JSON reducido y cacheado en el CDN) para que la página cargue al instante y filtre sin recargar.
  const [loaded, setLoaded] = useState<Product[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    fetch("/api/catalogo").then((r) => (r.ok ? r.json() : Promise.reject())).then((d: { products: Product[] }) => { if (live) setLoaded(d.products); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);
  const PRODUCTS = loaded ?? SIN_PRODUCTOS;
  const BRANDS = useMemo(() => Array.from(new Set(PRODUCTS.map((p) => p.brand).filter(Boolean) as string[])).sort(), [PRODUCTS]);
  const COLORS = useMemo(() => Array.from(new Map(PRODUCTS.map((p) => [p.colorGroup, p.colorHex])).entries()), [PRODUCTS]);
  const [cats, setCats] = useState<Category[]>(initial.cat ? [initial.cat as Category] : []);
  const [genders, setGenders] = useState<Gender[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [bands, setBands] = useState<string[]>([]);
  const [size, setSize] = useState<number | null>(null);
  const [brands, setBrands] = useState<string[]>([]);
  const [onlySale, setOnlySale] = useState(!!initial.oferta);
  const [sort, setSort] = useState<Sort>("destacados");
  const [showFilters, setShowFilters] = useState(false);
  const q = (initial.q ?? "").toLowerCase().trim();
  const STEP = 24;

  const toggle = <T,>(arr: T[], v: T, set: (a: T[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  // "Ver más": se reinicia a 24 cuando cambia cualquier filtro u orden.
  const sig = JSON.stringify([q, cats, genders, brands, colors, bands, size, onlySale, sort]);
  const [more, setMore] = useState({ sig, n: STEP });
  const shown = more.sig === sig ? more.n : STEP;
  const list = useMemo(() => {
    let r = PRODUCTS.filter((p) => {
      if (q && !`${p.name} ${p.colorName} ${p.brand ?? ""} ${CATEGORY_LABEL[p.category]}`.toLowerCase().includes(q)) return false;
      if (cats.length && !cats.includes(p.category)) return false;
      if (genders.length && !genders.includes(p.gender)) return false;
      if (brands.length && !(p.brand && brands.includes(p.brand))) return false;
      if (colors.length && !colors.includes(p.colorGroup)) return false;
      if (onlySale && !p.salePrice) return false;
      if (size !== null && p.sizesOut.includes(size)) return false;
      if (bands.length) {
        const price = finalPrice(p);
        if (!PRICE_BANDS.some((b) => bands.includes(b.id) && price >= b.min && price < b.max)) return false;
      }
      return true;
    });
    if (sort === "precio-asc") r = [...r].sort((a, b) => finalPrice(a) - finalPrice(b));
    if (sort === "precio-desc") r = [...r].sort((a, b) => finalPrice(b) - finalPrice(a));
    if (sort === "nuevo") r = [...r].sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew));
    if (sort === "destacados") r = [...r].sort((a, b) => Number(!!b.bestseller) - Number(!!a.bestseller));
    return r;
  }, [PRODUCTS, q, cats, genders, brands, colors, bands, size, onlySale, sort]);

  const activeCount = cats.length + genders.length + brands.length + colors.length + bands.length + (size ? 1 : 0) + (onlySale ? 1 : 0);
  const clear = () => { setCats([]); setGenders([]); setBrands([]); setColors([]); setBands([]); setSize(null); setOnlySale(false); };

  const check = "size-5 accent-black";
  const filters = (
    <div>
      <Group title="Estilo">
        {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
          <label key={c} className="flex items-center gap-3 py-1.5 cursor-pointer"><input type="checkbox" className={check} checked={cats.includes(c)} onChange={() => toggle(cats, c, setCats)} />{CATEGORY_LABEL[c]}</label>
        ))}
      </Group>
      <Group title="Género">
        {(Object.keys(GENDER_LABEL) as Gender[]).map((g) => (
          <label key={g} className="flex items-center gap-3 py-1.5 cursor-pointer"><input type="checkbox" className={check} checked={genders.includes(g)} onChange={() => toggle(genders, g, setGenders)} />{GENDER_LABEL[g]}</label>
        ))}
      </Group>
      {BRANDS.length > 0 && (
        <Group title="Marca">
          {BRANDS.map((b) => (
            <label key={b} className="flex items-center gap-3 py-1.5 cursor-pointer"><input type="checkbox" className={check} checked={brands.includes(b)} onChange={() => toggle(brands, b, setBrands)} />{b}</label>
          ))}
        </Group>
      )}
      <Group title="Talla (COL)">
        <div className="grid grid-cols-5 gap-2">
          {SIZES.map((s) => (
            <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(size === s ? null : s)} className={`h-11 rounded-lg border text-sm font-semibold ${size === s ? "bg-ink text-white border-ink" : "border-line hover:border-ink"}`}>{s}</button>
          ))}
        </div>
      </Group>
      <Group title="Color">
        <div className="flex flex-wrap gap-2.5">
          {COLORS.map(([name, hex]) => (
            <button key={name} type="button" aria-pressed={colors.includes(name)} aria-label={name} title={name} onClick={() => toggle(colors, name, setColors)}
              className={`size-10 rounded-full border-2 ${colors.includes(name) ? "border-ink ring-2 ring-offset-2 ring-ink" : "border-line"}`} style={{ background: hex }} />
          ))}
        </div>
      </Group>
      <Group title="Precio">
        {PRICE_BANDS.map((b) => (
          <label key={b.id} className="flex items-center gap-3 py-1.5 cursor-pointer"><input type="checkbox" className={check} checked={bands.includes(b.id)} onChange={() => toggle(bands, b.id, setBands)} />{b.label}</label>
        ))}
      </Group>
      <Group title="Ofertas">
        <label className="flex items-center gap-3 py-1.5 cursor-pointer"><input type="checkbox" className={check} checked={onlySale} onChange={() => setOnlySale(!onlySale)} />Solo en oferta</label>
      </Group>
    </div>
  );

  return (
    <div className="container-x py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">{q ? `Resultados para “${initial.q}”` : cats.length === 1 ? CATEGORY_LABEL[cats[0]] : "Todos los tenis"}</h1>
          <p className="text-muted mt-1" aria-live="polite">{list.length} {list.length === 1 ? "producto" : "productos"}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="lg:hidden"><button className="btn btn-ghost !min-h-11 !px-5" onClick={() => setShowFilters(true)}>Filtros{activeCount ? ` (${activeCount})` : ""}</button></div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <span className="sr-only md:not-sr-only">Ordenar por</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-11 rounded-full border border-line bg-paper px-4 text-sm font-semibold">
              <option value="destacados">Destacados</option>
              <option value="nuevo">Más reciente</option>
              <option value="precio-asc">Precio: menor a mayor</option>
              <option value="precio-desc">Precio: mayor a menor</option>
            </select>
          </label>
        </div>
      </div>

      {activeCount > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 items-center">
          {cats.map((c) => <button key={c} onClick={() => toggle(cats, c, setCats)} className="chip">{CATEGORY_LABEL[c]} ✕</button>)}
          {brands.map((b) => <button key={b} onClick={() => toggle(brands, b, setBrands)} className="chip">{b} ✕</button>)}
          {genders.map((g) => <button key={g} onClick={() => toggle(genders, g, setGenders)} className="chip">{GENDER_LABEL[g]} ✕</button>)}
          {colors.map((c) => <button key={c} onClick={() => toggle(colors, c, setColors)} className="chip capitalize">{c} ✕</button>)}
          {bands.map((b) => <button key={b} onClick={() => toggle(bands, b, setBands)} className="chip">{PRICE_BANDS.find((x) => x.id === b)?.label} ✕</button>)}
          {size && <button onClick={() => setSize(null)} className="chip">Talla {size} ✕</button>}
          {onlySale && <button onClick={() => setOnlySale(false)} className="chip">Ofertas ✕</button>}
          <button onClick={clear} className="text-sm font-bold underline underline-offset-4 ml-1">Limpiar todo</button>
        </div>
      )}

      <div className="mt-6 grid lg:grid-cols-[250px_1fr] gap-10">
        <aside className="hidden lg:block" aria-label="Filtros">{filters}</aside>
        <div>
          {loaded === null ? (
        <p className="py-16 text-center text-muted" aria-busy={!failed}>{failed ? "No se pudo cargar el catálogo. Recarga la página." : "Cargando tenis…"}</p>
      ) : list.length === 0 ? (
            <div className="rounded-2xl bg-concrete p-10 text-center">
              <p className="font-extrabold text-xl">No encontramos tenis con esos filtros</p>
              <p className="text-muted mt-2">Prueba quitando alguno o escríbenos por WhatsApp y te ayudamos a encontrarlo.</p>
              <button onClick={clear} className="btn btn-primary mt-5">Limpiar filtros</button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-x-3 gap-y-8 md:gap-x-5">
                {list.slice(0, shown).map((p, i) => <ProductCard key={p.slug} p={p} priority={i < 3} />)}
              </div>
              {list.length > shown && (
                <div className="mt-12 text-center">
                  <p className="text-[12px] text-muted mb-4">Mostrando {shown} de {list.length}</p>
                  <button onClick={() => setMore({ sig, n: shown + STEP })} className="btn btn-ghost">Ver más</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filtros">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowFilters(false)} />
          <div className="absolute bottom-0 inset-x-0 max-h-[88dvh] overflow-y-auto bg-paper rounded-t-3xl p-5 pb-28">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-extrabold">Filtros</h2>
              <button onClick={() => setShowFilters(false)} aria-label="Cerrar filtros" className="size-11 grid place-items-center text-2xl">✕</button>
            </div>
            {filters}
            <div className="fixed bottom-0 inset-x-0 bg-paper border-t border-line p-4 flex gap-3">
              <button onClick={clear} className="btn btn-ghost flex-1">Limpiar</button>
              <button onClick={() => setShowFilters(false)} className="btn btn-primary flex-[2]">Ver {list.length} productos</button>
            </div>
          </div>
        </div>
      )}
      <style>{`.chip{display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;background:var(--concrete);font-size:13px;font-weight:600}.chip:hover{background:var(--line)}`}</style>
      <p className="sr-only">Precios en pesos colombianos. Ejemplo: {cop(250000)}.</p>
    </div>
  );
}
