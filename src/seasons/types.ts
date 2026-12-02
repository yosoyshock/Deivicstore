import type { ComponentType } from "react";

/** Una temporada decorada del sitio (Navidad, Halloween...). Cada una vive en su carpeta: src/seasons/<id>/ */
export type SeasonTheme = {
  /** Identificador corto, sin espacios. Es también el valor de NEXT_PUBLIC_SEASON y de ?season= */
  id: string;
  /** Nombre para mostrar */
  name: string;
  /** Inicio de temporada, "MM-DD". Se repite cada año. */
  from: string;
  /** Fin de temporada (inclusive), "MM-DD". Puede ser menor que `from` si cruza el año (11-15 → 01-06). */
  until: string;
  /** Logo de la temporada; si falta se usa el logo normal. Imagen en public/seasons/<id>/ */
  logo?: { src: string; width: number; height: number };
  /** Descuento de la temporada, si lo tiene. Se añade al pedido de WhatsApp cuando el cliente lo copia. */
  promo?: { code: string; percent: number };

  /* Piezas opcionales. Cada una se monta en una "ranura" fija del sitio (ver Slots.tsx). */
  /** Capa fija sobre toda la página: nieve, murciélagos, ventanas emergentes, botones flotantes. */
  Overlay?: ComponentType<{ theme: SeasonTheme }>;
  /** Franja justo bajo la cabecera (guirnaldas, telarañas...). `hidden` es true con el menú o el buscador abiertos. */
  HeaderBand?: ComponentType<{ theme: SeasonTheme; hidden?: boolean }>;
  /** Decoración sobre el borde superior del pie de página. */
  FooterDecor?: ComponentType<{ theme: SeasonTheme }>;
};
