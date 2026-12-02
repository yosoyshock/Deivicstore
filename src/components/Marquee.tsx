/**
 * Cinta de avisos que corre sin fin.
 * Mecánica medida en la referencia: 4 copias del mismo grupo, la pista avanza -25% (una copia) en 30 s, lineal,
 * y el punto separador mide 4px con 28px de margen a cada lado. Se pausa con el mouse.
 * Con "reducir movimiento" se detiene (ver globals.css).
 */
// Un solo mensaje, repetido, para que se lea de un vistazo.
const MESSAGE = "Envío gratis a todo el país";
const REPEATS = 5; // veces que se repite dentro de cada grupo (para cubrir pantallas anchas)

function Group({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="flex items-center shrink-0" aria-hidden={hidden || undefined}>
      {Array.from({ length: REPEATS }, (_, i) => (
        <span key={i} className="contents">
          <span className="py-[9px] md:py-[11px] text-[12px] md:text-[13px] font-semibold tracking-[0.14em] uppercase whitespace-nowrap leading-[1.2]">{MESSAGE}</span>
          <span aria-hidden className="size-1 rounded-full bg-current opacity-60 shrink-0 mx-5 md:mx-7" />
        </span>
      ))}
    </div>
  );
}

export default function Marquee() {
  return (
    <div className="marquee overflow-hidden bg-ink text-white" role="region" aria-label="Avisos de la tienda">
      <div className="marquee-track">
        <Group />
        <Group hidden />
        <Group hidden />
        <Group hidden />
      </div>
    </div>
  );
}
