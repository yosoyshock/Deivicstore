import type { SeasonTheme } from "../types";
import Gifts from "./Gifts";
import Lights from "./Lights";
import Overlay from "./Overlay";

/**
 * Navidad: luces bajo la cabecera, regalos sobre el pie de página, nieve que reacciona al scroll,
 * cuadro de descuento y el logo con gorro. Estilos en ./season.css. Fotos originales en design/seasons/navidad/.
 */
export const navidad: SeasonTheme = {
  id: "navidad",
  name: "Navidad",
  from: "11-15",
  until: "01-06",
  logo: { src: "/seasons/navidad/logo.webp", width: 720, height: 535 },
  promo: { code: "NAVIDAD10", percent: 10 },
  Overlay,
  HeaderBand: Lights,
  FooterDecor: Gifts,
};
