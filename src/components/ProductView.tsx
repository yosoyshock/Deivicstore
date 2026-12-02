"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { cop } from "@/lib/config";
import { CATEGORY_LABEL, GENDER_LABEL, SIZES, SIZE_GUIDE, type Product } from "@/lib/products";
import { useStore } from "./CartProvider";

export default function ProductView({ p }: { p: Product }) {
  const { add, favorites, toggleFav } = useStore();
  const [img, setImg] = useState(0);
  const [size, setSize] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [added, setAdded] = useState(false);
  const [guide, setGuide] = useState(false);
  const fav = favorites.includes(p.slug);

  const addToBag = () => {
    if (size === null) {
      setError(true);
      return;
    }
    add(p.slug, size);
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  return (
    <div className="container-x py-6 md:py-10">
      <nav aria-label="Migas de pan" className="text-sm text-muted mb-5">
        <Link href="/tenis" className="hover:text-ink">Tenis</Link> / <Link href={`/tenis?cat=${p.category}`} className="hover:text-ink">{CATEGORY_LABEL[p.category]}</Link> / <span className="text-ink font-semibold">{p.name}</span>
      </nav>
      <div className="grid grid-cols-1 md:grid-cols-[1.25fr_1fr] gap-8 lg:gap-14">
        <div className="min-w-0 md:grid md:grid-cols-[80px_1fr] gap-4">
          <div className="hidden md:flex flex-col gap-3 order-1" role="tablist" aria-label="Fotos">
            {p.images.map((src, i) => (
              <button key={src} role="tab" aria-selected={i === img} aria-label={`Foto ${i + 1}`} onClick={() => setImg(i)}
                className={`relative aspect-square overflow-hidden rounded-xl border-2 ${i === img ? "border-ink" : "border-transparent"}`}>
                <Image src={src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
          <div className="order-2 min-w-0">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-concrete">
              <Image key={img} src={p.images[img]} alt={`${p.name}, foto ${img + 1}`} fill priority sizes="(min-width:768px) 55vw, 100vw" className="object-cover" />
              {p.images.length > 1 && (
                <>
                  <button aria-label="Foto anterior" onClick={() => setImg((img - 1 + p.images.length) % p.images.length)} className="absolute left-3 top-1/2 -translate-y-1/2 size-11 rounded-full bg-white/90 hover:bg-white grid place-items-center text-lg">‹</button>
                  <button aria-label="Foto siguiente" onClick={() => setImg((img + 1) % p.images.length)} className="absolute right-3 top-1/2 -translate-y-1/2 size-11 rounded-full bg-white/90 hover:bg-white grid place-items-center text-lg">›</button>
                </>
              )}
            </div>
            <div className="md:hidden flex gap-2 mt-3 overflow-x-auto pb-1">
              {p.images.map((src, i) => (
                <button key={src} aria-label={`Foto ${i + 1}`} onClick={() => setImg(i)} className={`relative size-16 shrink-0 overflow-hidden rounded-xl border-2 ${i === img ? "border-ink" : "border-transparent"}`}>
                  <Image src={src} alt="" fill sizes="64px" className="object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-muted font-semibold text-sm">{p.brand && <span className="text-gold font-extrabold tracking-[0.14em] uppercase mr-2">{p.brand}</span>}{CATEGORY_LABEL[p.category]} · {GENDER_LABEL[p.gender]}</p>
          <h1 className="mt-1 text-3xl md:text-4xl font-extrabold tracking-tight">{p.name}</h1>
          <p className="mt-3 text-2xl">
            <span className="font-extrabold">{cop(p.salePrice ?? p.price)}</span>
            {p.salePrice && <span className="ml-3 text-muted line-through text-lg">{cop(p.price)}</span>}
          </p>
          <p className="text-ok font-semibold text-sm mt-1">Envío gratis</p>

          <div className="mt-6 flex items-center gap-3">
            <span className="size-6 rounded-full border border-line" style={{ background: p.colorHex }} aria-hidden />
            <span className="font-semibold">{p.colorName}</span>
          </div>

          <div className="mt-7">
            <div className="flex items-center justify-between">
              <h2 className="font-bold" id="talla">Escoge tu talla (COL)</h2>
              <button className="text-sm font-bold underline underline-offset-4" onClick={() => setGuide(true)}>Guía de tallas</button>
            </div>
            <div role="radiogroup" aria-labelledby="talla" className="mt-3 grid grid-cols-5 gap-2">
              {SIZES.map((s) => {
                const out = p.sizesOut.includes(s);
                return (
                  <button key={s} role="radio" aria-checked={size === s} disabled={out} aria-label={out ? `Talla ${s}, agotada` : `Talla ${s}`}
                    onClick={() => { setSize(s); setError(false); }}
                    className={`h-12 rounded-xl border text-[15px] font-semibold transition ${out ? "text-muted/50 border-line line-through cursor-not-allowed" : size === s ? "bg-ink text-white border-ink" : "border-line hover:border-ink"}`}>
                    {s}
                  </button>
                );
              })}
            </div>
            {error && <p role="alert" className="mt-2 text-danger font-semibold text-sm">Escoge una talla para continuar.</p>}
          </div>

          <div className="mt-6 flex gap-3">
            <button onClick={addToBag} className="btn btn-primary flex-1">{added ? "Agregado ✓" : "Agregar al carrito"}</button>
            <button onClick={() => toggleFav(p.slug)} aria-pressed={fav} aria-label={fav ? "Quitar de favoritos" : "Guardar en favoritos"} className="btn btn-ghost !px-0 w-12">
              <svg width="22" height="22" viewBox="0 0 24 24" fill={fav ? "#b3261e" : "none"} stroke={fav ? "#b3261e" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round" aria-hidden><path d="M12 20s-7-4.4-9-9a5 5 0 019-3 5 5 0 019 3c-2 4.6-9 9-9 9z" /></svg>
            </button>
          </div>
          {added && (
            <p className="mt-3 text-sm" role="status">Listo. <Link href="/carrito" className="font-bold underline underline-offset-4">Ir al carrito y pedir por WhatsApp</Link></p>
          )}

          {(() => {
            // Ficha corta: primera línea = frase de apertura; las líneas con "•" = puntos clave.
            const lines = p.description.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
            const intro = lines.filter((l) => !l.startsWith("•"));
            const bullets = lines.filter((l) => l.startsWith("•")).map((l) => l.replace(/^•\s*/, ""));
            return (
              <div className="mt-8 text-[15px] leading-relaxed text-ink-soft">
                {intro.map((l) => <p key={l}>{l}</p>)}
                {bullets.length > 0 && <ul className="mt-3 space-y-1.5">{bullets.map((b) => <li key={b} className="flex gap-2"><span aria-hidden>•</span><span>{b}</span></li>)}</ul>}
              </div>
            );
          })()}
          <dl className="mt-6 divide-y divide-line border-y border-line text-[15px]">
            <div className="flex justify-between py-3"><dt className="text-muted">Referencia</dt><dd className="font-semibold">{p.sku}</dd></div>
            <div className="flex justify-between py-3"><dt className="text-muted">Envío</dt><dd className="font-semibold">Gratis</dd></div>
            <div className="flex justify-between py-3"><dt className="text-muted">Pago</dt><dd className="font-semibold text-right">Se acuerda por WhatsApp</dd></div>
            <div className="flex justify-between py-3"><dt className="text-muted">Cambio de talla</dt><dd className="font-semibold text-right">Hasta 5 días · <Link href="/ayuda#cambios" className="underline underline-offset-4">condiciones</Link></dd></div>
            <div className="flex justify-between py-3"><dt className="text-muted">Garantía</dt><dd className="font-semibold text-right">Por defectos de fábrica</dd></div>
            <div className="flex justify-between py-3"><dt className="text-muted">Incluye</dt><dd className="font-semibold text-right">Caja o empaque y obsequio sorpresa</dd></div>
          </dl>
        </div>
      </div>

      {guide && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Guía de tallas">
          <div className="absolute inset-0 bg-black/50" onClick={() => setGuide(false)} />
          <div className="relative bg-paper rounded-3xl p-6 w-full max-w-lg max-h-[85dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold">Guía de tallas</h2>
              <button onClick={() => setGuide(false)} aria-label="Cerrar" className="size-11 grid place-items-center text-2xl">✕</button>
            </div>
            <table className="w-full mt-4 text-sm text-center">
              <thead><tr className="border-b border-line text-muted"><th className="py-2">COL</th><th>US (H / M)</th><th>EU</th><th>cm</th></tr></thead>
              <tbody>{SIZE_GUIDE.map((r) => <tr key={r.col} className="border-b border-line/60"><td className="py-2 font-bold">{r.col}</td><td>{r.us}</td><td>{r.eu}</td><td>{r.cm}</td></tr>)}</tbody>
            </table>
            <p className="text-muted text-xs mt-3">Tabla de ejemplo. Se reemplaza por la tuya.</p>
          </div>
        </div>
      )}
    </div>
  );
}
