"use client";
import Image from "next/image";
import Link from "next/link";
import { cop } from "@/lib/config";
import { CATEGORY_LABEL, type Product } from "@/lib/products";
import { useStore } from "./CartProvider";

export default function ProductCard({ p, priority = false }: { p: Product; priority?: boolean }) {
  const { favorites, toggleFav } = useStore();
  const fav = favorites.includes(p.slug);
  const second = p.images[1];
  const off = p.salePrice ? Math.round((1 - p.salePrice / p.price) * 100) : 0;
  return (
    <div className="group relative">
      <Link href={`/t/${p.slug}`} className="block">
        <div className="relative aspect-square overflow-hidden bg-concrete">
          <Image
            src={p.images[0]}
            alt={`${p.name}, ${p.colorName}`}
            fill
            priority={priority}
            sizes="(min-width:1024px) 25vw, (min-width:640px) 33vw, 50vw"
            className={`object-cover transition-all duration-500 ease-out group-hover:scale-[1.04] ${second ? "md:group-hover:opacity-0" : ""}`}
          />
          {second && (
            <Image
              src={second}
              alt=""
              fill
              sizes="(min-width:1024px) 25vw, (min-width:640px) 33vw, 50vw"
              className="object-cover opacity-0 transition-opacity duration-500 ease-out md:group-hover:opacity-100"
            />
          )}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {p.isNew && <span className="bg-white text-ink text-[10px] font-medium tracking-[0.14em] uppercase px-2.5 py-1">Nuevo</span>}
            {p.bestseller && <span className="bg-ink text-white text-[10px] font-medium tracking-[0.14em] uppercase px-2.5 py-1">Más pedido</span>}
            {off > 0 && <span className="bg-ink text-white text-[10px] font-medium tracking-[0.1em] px-2.5 py-1">-{off}%</span>}
          </div>
        </div>
        <div className="pt-4">
          <h3 className="text-[12px] font-medium tracking-[0.14em] uppercase leading-tight">{p.name}</h3>
          <p className="text-muted text-[12px] mt-1.5">{p.brand ? `${p.brand} · ` : ""}{p.colorName}</p>
          <p className="mt-2 text-[13px]">
            <span className="font-medium">{cop(p.salePrice ?? p.price)}</span>
            {p.salePrice && <span className="ml-2 text-muted line-through text-[12px]">{cop(p.price)}</span>}
          </p>
          <span className="inline-block mt-2.5 border border-ink/40 px-2 py-0.5 text-[9px] tracking-[0.18em] uppercase text-muted">{CATEGORY_LABEL[p.category]}</span>
        </div>
      </Link>
      <button
        onClick={() => toggleFav(p.slug)}
        aria-pressed={fav}
        aria-label={fav ? `Quitar ${p.name} de favoritos` : `Guardar ${p.name} en favoritos`}
        className="absolute right-2.5 top-2.5 size-10 grid place-items-center rounded-full bg-white/80 hover:bg-white active:scale-90 transition"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill={fav ? "#b3261e" : "none"} stroke={fav ? "#b3261e" : "currentColor"} strokeWidth="1.4" strokeLinejoin="round" aria-hidden>
          <path d="M12 20s-7-4.4-9-9a5 5 0 019-3 5 5 0 019 3c-2 4.6-9 9-9 9z" />
        </svg>
      </button>
    </div>
  );
}
