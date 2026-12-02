/* eslint-disable @next/next/no-img-element -- las imágenes temporales son archivos locales (ver lib/placeholders.ts) */
import Link from "next/link";
import { cop } from "@/lib/config";
import type { Product } from "@/lib/products";
import { pickProductImages } from "@/lib/placeholders";

/** Tarjeta de carrusel: dos fotos que se cambian al pasar el mouse, precio y botón de opciones. */
export default function ShelfCard({ p, index }: { p: Product; index: number }) {
  const [a, b] = pickProductImages(index, p.images);
  const off = p.salePrice ? Math.round((1 - p.salePrice / p.price) * 100) : 0;
  return (
    <Link href={`/t/${p.slug}`} className="group block">
      <div className="relative aspect-square overflow-hidden bg-concrete">
        <img src={a} alt={`${p.name}, ${p.colorName}`} loading="lazy" referrerPolicy="no-referrer" className={`absolute inset-0 size-full object-cover transition duration-500 ease-out group-hover:scale-[1.04] ${b ? "md:group-hover:opacity-0" : ""}`} />
        {b && <img src={b} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500 ease-out md:group-hover:opacity-100" />}
        {off > 0 && <span className="absolute left-3 top-3 bg-ink text-white text-[10px] font-medium tracking-[0.1em] px-2.5 py-1">-{off}%</span>}
      </div>
      <h3 className="mt-4 text-[12px] font-medium tracking-[0.14em] uppercase leading-tight">{p.name}</h3>
      <p className="mt-2 text-[13px]">
        <span className="font-medium">{cop(p.salePrice ?? p.price)}</span>
        {p.salePrice && <span className="ml-2 text-muted line-through text-[12px]">{cop(p.price)}</span>}
      </p>
      <span className="btn btn-ghost mt-4 w-full !min-h-11 !px-4">Ver opciones</span>
    </Link>
  );
}
