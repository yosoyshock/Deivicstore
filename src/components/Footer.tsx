import Image from "next/image";
import Link from "next/link";
import { STORE } from "@/lib/config";
import { SeasonFooterDecor } from "@/seasons/Slots";

const H = "text-[11px] font-medium tracking-[0.24em] uppercase mb-5";
const UL = "space-y-3 text-[13px] text-muted";

export default function Footer() {
  return (
    <footer className="relative mt-24 border-t border-line bg-paper">
      <SeasonFooterDecor />
      <div className="container-x py-16 grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Image src="/logo1.png" alt="Deivic Store" width={300} height={300} className="h-32 w-auto -ml-10 -my-6" />
          <p className="mt-6 max-w-xs text-[13px] text-muted leading-relaxed">
            Pídelos por WhatsApp. Envío gratis a todo el país.
          </p>
          <a href={STORE.instagram} target="_blank" rel="noopener noreferrer" className="inline-block mt-5 text-[12px] font-medium tracking-[0.16em] uppercase border-b border-ink pb-0.5 hover:opacity-60">
            Instagram {STORE.instagramHandle}
          </a>
        </div>
        <div>
          <h2 className={H}>Comprar</h2>
          <ul className={UL}>
            <li><Link href="/tenis" className="hover:text-ink">Todos los tenis</Link></li>
            <li><Link href="/tenis?oferta=1" className="hover:text-ink">Promociones</Link></li>
            <li><Link href="/favoritos" className="hover:text-ink">Favoritos</Link></li>
            <li><Link href="/carrito" className="hover:text-ink">Mi carrito</Link></li>
          </ul>
        </div>
        <div>
          <h2 className={H}>Ayuda</h2>
          <ul className={UL}>
            <li><Link href="/ayuda#envios" className="hover:text-ink">Envíos</Link></li>
            <li><Link href="/ayuda#pagos" className="hover:text-ink">Formas de pago</Link></li>
            <li><Link href="/ayuda#cambios" className="hover:text-ink">Cambios y devoluciones</Link></li>
            <li><Link href="/ayuda#tallas" className="hover:text-ink">Guía de tallas</Link></li>
            <li><Link href="/contacto" className="hover:text-ink">Contacto</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-[11px] tracking-[0.12em] uppercase text-muted">
        © {STORE.name} · {STORE.city}
      </div>
    </footer>
  );
}
