"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "./CartProvider";
import { SeasonHeaderBand, SeasonLogo } from "@/seasons/Slots";

const NAV = [
  { href: "/tenis", label: "Todos los tenis" },
  { href: "/tenis?cat=lifestyle", label: "Lifestyle" },
  { href: "/tenis?cat=running", label: "Running" },
  { href: "/tenis?cat=retro", label: "Retro" },
  { href: "/tenis?cat=botas", label: "Botas" },
  { href: "/tenis?oferta=1", label: "Ofertas" },
];

function Icon({ d, label }: { d: string; label: string }) {
  return (
    <svg aria-label={label} role="img" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const SEARCH = "M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3";

/**
 * Cabecera como la de la referencia: fondo negro, buscador a la izquierda, logo centrado,
 * favoritos y carrito a la derecha, y el menú centrado en una segunda fila.
 * La cinta de avisos vive aparte (layout) y se va al hacer scroll; la cabecera queda pegada arriba.
 */
export default function Header() {
  const { count, favorites, ready } = useStore();
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    setOpen(false);
    setSearching(false);
    router.push(term ? `/tenis?q=${encodeURIComponent(term)}` : "/tenis");
  };

  const iconBtn = "relative grid size-11 place-items-center text-ink hover:opacity-60 transition-opacity";
  const badge = "absolute top-1.5 right-0.5 bg-ink text-white text-[10px] font-semibold min-w-4 h-4 rounded-full grid place-items-center px-1";

  return (
    <header className="sticky top-0 z-40 bg-paper text-ink border-b border-line">
      <div className="container-x grid grid-cols-[1fr_auto_1fr] items-center h-[64px] md:h-[84px]">
        <div className="flex items-center -ml-2.5">
          <button className="md:hidden grid size-11 place-items-center" aria-label="Abrir menú" aria-expanded={open} onClick={() => setOpen(!open)}>
            <Icon label="Menú" d={open ? "M6 6l12 12M18 6L6 18" : "M4 8h16M4 16h16"} />
          </button>
          <button className={`hidden md:grid ${iconBtn}`} aria-label="Buscar" aria-expanded={searching} onClick={() => setSearching(!searching)}>
            <Icon label="Buscar" d={SEARCH} />
          </button>
        </div>
        <Link href="/" aria-label="Deivic Store, inicio" className="flex items-center justify-center">
          {/* LOGO1 (versión normal). Tiene mucho margen blanco: se amplía y se recorta dentro de su caja. */}
          <span className="block w-[68px] md:w-[96px]">
            <SeasonLogo />
          </span>
        </Link>
        <div className="flex items-center justify-end -mr-2.5">
          <Link href="/favoritos" className={iconBtn} aria-label={`Favoritos${ready ? `, ${favorites.length}` : ""}`}>
            <Icon label="Favoritos" d="M12 20s-7-4.4-9-9a5 5 0 019-3 5 5 0 019 3c-2 4.6-9 9-9 9z" />
            {ready && favorites.length > 0 && <span className={badge}>{favorites.length}</span>}
          </Link>
          <Link href="/carrito" className={iconBtn} aria-label={`Carrito${ready ? `, ${count} productos` : ""}`}>
            <Icon label="Carrito" d="M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 016 0v2" />
            {ready && count > 0 && <span className={badge}>{count}</span>}
          </Link>
        </div>
      </div>

      <nav aria-label="Principal" className="hidden md:flex justify-center gap-8 pb-3.5 -mt-1 text-[14px]">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className="py-1 text-ink/70 hover:text-ink underline-offset-[6px] hover:underline decoration-1 transition-colors whitespace-nowrap">
            {n.label}
          </Link>
        ))}
      </nav>

      {searching && (
        <form onSubmit={submit} role="search" className="hidden md:block border-t border-line">
          <div className="container-x flex items-center h-14 gap-3">
            <label htmlFor="q" className="sr-only">Buscar tenis</label>
            <input id="q" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tenis" className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-muted" />
            <button aria-label="Buscar" className="p-2"><Icon label="Buscar" d={SEARCH} /></button>
          </div>
        </form>
      )}

      {open && (
        <div className="md:hidden border-t border-line bg-paper">
          <form onSubmit={submit} role="search" className="container-x py-3">
            <div className="flex items-center px-4 h-11 border border-line">
              <label htmlFor="qm" className="sr-only">Buscar tenis</label>
              <input id="qm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tenis" className="bg-transparent outline-none text-base flex-1 placeholder:text-muted" />
            </div>
          </form>
          <nav aria-label="Móvil" className="container-x pb-4 flex flex-col">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="py-4 text-[15px] border-b border-line">
                {n.label}
              </Link>
            ))}
            <Link href="/ayuda" onClick={() => setOpen(false)} className="py-3 text-muted">Ayuda y envíos</Link>
          </nav>
        </div>
      )}
      <SeasonHeaderBand hidden={open || searching} />
    </header>
  );
}
