"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { STORE } from "@/lib/config";
import { store, useMounted, usePrefersReducedMotion } from "../browser";
import { formatMonthDay } from "../dates";
import { claimPromo } from "../promo";
import type { SeasonTheme } from "../types";
import { OPEN_PROMO_EVENT } from "./events";
import Snow from "./Snow";

const REPEAT_AFTER_MS = 3 * 24 * 60 * 60 * 1000; // el cuadro solo reaparece solo cada 3 días
const SEEN_KEY = "season:navidad:promo-seen";
const SNOW_KEY = "season:navidad:snow";

function GiftIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3.5" y="10" width="17" height="10.5" rx="1" fill="#d6322a" />
      <rect x="2.5" y="7" width="19" height="4" rx="1" fill="#d6322a" />
      <rect x="10.8" y="7" width="2.4" height="13.5" fill="#f0b429" />
      <path d="M12 7C9 2.5 5.5 4.5 8 6.4c1 .6 2.8.6 4 .6zM12 7c3-4.500 6.500-2.500 4-.6-1 .6-2.800.6-4 .6z" fill="#f0b429" />
    </svg>
  );
}

function SnowIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
      <path d="M12 2v20M3.3 7l17.400 10M3.300 17l17.400-10M9.500 3.500 12 6l2.500-2.500M9.500 20.500 12 18l2.500 2.500" />
    </svg>
  );
}

/**
 * Capa de Navidad: nieve, botones de regalo/nieve y el cuadro de descuento.
 * El cuadro no bloquea la página: no hay fondo oscuro, se cierra con la X o con Esc, y vuelve solo cada 3 días.
 */
export default function Overlay({ theme }: { theme: SeasonTheme }) {
  const promo = theme.promo;
  const path = usePathname();
  const ready = useMounted();
  const reduced = usePrefersReducedMotion();
  const [snowPref, setSnowPref] = useState(() => store.get(SNOW_KEY) !== "off");
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [seen, setSeen] = useState(() => Number(store.get(SEEN_KEY) ?? 0) > 0);
  const snow = snowPref && !reduced;

  const close = useCallback(() => {
    setOpen(false);
    setSeen(true);
    store.set(SEEN_KEY, String(Date.now()));
  }, []);

  // Aparece solo, sin prisa, y no en el carrito para no estorbar al pagar.
  useEffect(() => {
    if (!ready || !promo || path.startsWith("/carrito")) return;
    const last = Number(store.get(SEEN_KEY) ?? 0);
    if (last && Date.now() - last < REPEAT_AFTER_MS) return;
    const t = setTimeout(() => setOpen(true), 3200);
    return () => clearTimeout(t);
  }, [ready, promo, path]);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_PROMO_EVENT, show);
    return () => window.removeEventListener(OPEN_PROMO_EVENT, show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const copy = async () => {
    if (!promo) return;
    try {
      await navigator.clipboard.writeText(promo.code);
    } catch {
      // sin permiso de portapapeles: el código queda visible para copiarlo a mano
    }
    claimPromo(theme.id, promo.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  const toggleSnow = () => {
    setSnowPref((s) => {
      store.set(SNOW_KEY, s ? "off" : "on");
      return !s;
    });
  };

  if (!ready) return null;

  return (
    <>
      {snow && <Snow />}

      {!open && (
        <div className="fixed z-30 right-4 bottom-[84px] md:right-6 md:bottom-[100px] flex flex-col-reverse items-center gap-2">
          {promo && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Ver el descuento de Navidad"
              className="xmas-fab relative grid size-11 place-items-center rounded-full bg-paper border border-line shadow-lg transition-transform hover:-translate-y-0.5 active:scale-95"
            >
              <GiftIcon />
              {!seen && <span className="absolute top-0.5 right-0.5 size-3 rounded-full bg-[#d6322a] ring-2 ring-white" />}
            </button>
          )}
          {!reduced && (
            <button
              type="button"
              onClick={toggleSnow}
              aria-pressed={snow}
              aria-label={snow ? "Quitar la nieve" : "Poner nieve"}
              className={`grid size-10 place-items-center rounded-full border shadow-md transition-colors active:scale-95 ${snow ? "bg-ink text-white border-ink" : "bg-paper text-ink border-line hover:border-ink"}`}
            >
              <SnowIcon />
            </button>
          )}
        </div>
      )}

      {open && promo && (
        <aside
          role="dialog"
          aria-label="Descuento de Navidad"
          className="xmas-card fixed z-50 left-4 bottom-4 right-[88px] md:right-auto md:left-6 md:bottom-6 md:w-[340px] bg-paper border border-line shadow-2xl"
        >
          <div className="h-1.5 xmas-stripe" />
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar"
            className="absolute top-2.5 right-1.5 grid size-10 place-items-center text-ink/60 hover:text-ink transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <div className="p-5 pt-4">
            <p className="eyebrow flex items-center gap-2"><GiftIcon /> {theme.name} en {STORE.name}</p>
            <p className="mt-3 text-[28px] leading-none font-light tracking-[0.04em]">{promo.percent}% de descuento</p>
            <p className="mt-2.5 text-[13px] text-muted leading-relaxed">
              En tu pedido por WhatsApp, hasta el {formatMonthDay(theme.until)}. Copia el código y lo añadimos a tu mensaje.
            </p>
            <div className="mt-4 flex items-stretch gap-2">
              <span className="flex-1 grid place-items-center border border-dashed border-ink/40 text-[15px] font-medium tracking-[0.2em]">
                {promo.code}
              </span>
              <button type="button" onClick={copy} className="btn btn-primary !min-h-11 !px-5" aria-live="polite">
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>
            <Link
              href="/tenis?oferta=1"
              onClick={close}
              className="mt-3 inline-block text-[12px] font-medium tracking-[0.16em] uppercase border-b border-ink pb-0.5 hover:opacity-60 transition-opacity"
            >
              Ver ofertas
            </Link>
          </div>
        </aside>
      )}
    </>
  );
}
