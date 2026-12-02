"use client";
import { Children, useCallback, useEffect, useRef, useState } from "react";

/**
 * Carrusel horizontal con scroll-snap, medido sobre el slider de la referencia:
 * espacio entre tarjetas 4px (móvil) / 8px (escritorio), margen izquierdo de 24px en móvil,
 * tarjetas que dejan ver un pedazo de la siguiente, scroll suave con imán al inicio de cada tarjeta,
 * y debajo flechas simples de 44px con contador "1 / N". Sin barra de scroll visible.
 */
export default function Carousel({
  children,
  label,
  itemClass = "car-item",
}: {
  children: React.ReactNode;
  label: string;
  itemClass?: string;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const items = Children.toArray(children);
  const total = items.length;
  const [current, setCurrent] = useState(1);
  const [prev, setPrev] = useState(false);
  const [next, setNext] = useState(total > 1);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    const second = first?.nextElementSibling as HTMLElement | null;
    const step = first && second ? second.offsetLeft - first.offsetLeft : first?.offsetWidth ?? 1;
    setCurrent(Math.min(total, Math.round(el.scrollLeft / Math.max(step, 1)) + 1));
    setPrev(el.scrollLeft > 4);
    setNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, [total]);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update]);

  const go = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    const second = first?.nextElementSibling as HTMLElement | null;
    const step = first && second ? second.offsetLeft - first.offsetLeft : el.clientWidth;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * step, behavior: reduce ? "auto" : "smooth" });
  };

  const btn = "size-11 grid place-items-center text-ink/75 hover:text-ink transition-colors disabled:text-ink/30 disabled:cursor-not-allowed";

  return (
    <div role="group" aria-roledescription="carrusel" aria-label={label}>
      <ul ref={ref} onScroll={update} className="carousel-track flex gap-1 md:gap-2 overflow-x-auto snap-x snap-mandatory scroll-smooth -mx-4 px-6 md:mx-0 md:px-0 scroll-pl-6 md:scroll-pl-0">
        {items.map((c, i) => (
          <li key={i} className={`snap-start shrink-0 ${itemClass}`}>{c}</li>
        ))}
      </ul>
      {total > 1 && (
        <div className="mt-4 flex items-center justify-center">
          <button type="button" aria-label="Anterior" disabled={!prev} onClick={() => go(-1)} className={btn}>
            <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="rotate-90"><path d="M1 1.5l5 5 5-5" /></svg>
          </button>
          <span className="min-w-[4.4rem] text-center text-[13px] tabular-nums" aria-live="polite">{current} / {total}</span>
          <button type="button" aria-label="Siguiente" disabled={!next} onClick={() => go(1)} className={btn}>
            <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="-rotate-90"><path d="M1 1.5l5 5 5-5" /></svg>
          </button>
        </div>
      )}
    </div>
  );
}
