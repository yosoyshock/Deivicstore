import { slugify } from "./admin-types";

/** Formato de la referencia (ver GUIA-DE-FICHAS.md): DS-MARCA-MODELO-GÉNERO-NNN. Ej.: DS-NIK-DUNK-M-004. */
const BRAND_CODES: Record<string, string> = {
  nike: "NIK", adidas: "ADI", jordan: "JOR", "new-balance": "NBL", puma: "PUM", reebok: "REE", "louis-vuitton": "LVT", on: "ONR",
  asics: "ASI", salomon: "SAL", vans: "VAN", "le-coq-sportif": "LCS", "dc-shoes": "DCS", converse: "CNV", "off-white": "OFW",
  coach: "COA", dior: "DIO", bape: "BAP", skechers: "SKE", osiris: "OSI", "golden-goose": "GGO", "alexander-mcqueen": "AMQ",
  timberland: "TIM", ugg: "UGG", "dolce-gabbana": "DGB",
};
const GENDER_CODE: Record<string, string> = { hombre: "H", mujer: "M", unisex: "U" };

export const brandCode = (brand: string): string => {
  const k = slugify(brand);
  return BRAND_CODES[k] ?? (k.replace(/-/g, "").slice(0, 3).toUpperCase() || "GEN");
};

/** Texto del modelo: el nombre sin la marca, en mayúsculas y sin símbolos. "Nike Dunk Low" → "DUNKLOW". */
function modelText(brand: string, name: string): string {
  const b = slugify(brand);
  let n = slugify(name);
  if (b && (n === b || n.startsWith(b + "-"))) n = n.slice(b.length).replace(/^-/, "");
  n = n.replace(/^retro-(?=\d)/, "r-"); // "Retro 4" -> R4, como en las referencias existentes
  return n.replace(/-/g, "").toUpperCase();
}

/**
 * Arma la referencia con lo que ya existe: reutiliza el código de modelo que ya usan otras referencias de esa marca
 * (si "DUNK" ya existe, "Dunk Low" también usa DUNK) y continúa el consecutivo de marca + modelo + género.
 */
export function suggestSku(brand: string, name: string, gender: string, existing: string[]): string {
  const g = GENDER_CODE[gender];
  if (!brand.trim() || !name.trim() || !g) return "";
  const bc = brandCode(brand);
  const text = modelText(brand, name);
  const known = new Set<string>();
  for (const s of existing) {
    const m = s.toUpperCase().match(/^DS-([A-Z0-9]+)-([A-Z0-9]+)-[HMU]-\d+$/);
    if (m && m[1] === bc) known.add(m[2]);
  }
  const reuse = [...known].filter((k) => k !== "GEN" && text.startsWith(k)).sort((a, b) => b.length - a.length)[0];
  const model = reuse ?? (text.slice(0, 6) || "GEN");
  const prefix = `DS-${bc}-${model}-${g}-`;
  let max = 0;
  for (const s of existing) {
    const u = s.toUpperCase();
    if (u.startsWith(prefix)) max = Math.max(max, Number(u.slice(prefix.length)) || 0);
  }
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}
