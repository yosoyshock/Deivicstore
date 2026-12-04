import { CATEGORY_LABEL, GENDER_LABEL, SIZES, type Category, type Gender } from "./products";

export type ProductInput = {
  id?: string;
  slug: string;
  sku: string;
  brand: string;
  name: string;
  category: Category;
  gender: Gender;
  color_name: string;
  color_group: string;
  color_hex: string;
  price_cop: number;
  sale_price_cop: number | null;
  is_new: boolean;
  bestseller: boolean;
  description: string;
  status: "draft" | "active" | "archived";
  images: string[];
  sizes: { size: number; stock: number }[];
};

export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Marcas conocidas del catálogo, para completar la marca cuando un producto llega sin ella. */
export const KNOWN_BRANDS = [
  "Nike", "Adidas", "Jordan", "New Balance", "Puma", "Reebok", "Louis Vuitton", "On", "Asics", "Salomon", "Vans", "Le Coq Sportif",
  "DC Shoes", "Converse", "Off White", "Coach", "Dior", "Bape", "Skechers", "Osiris", "Golden Goose", "Alexander McQueen",
  "Timberland", "UGG", "Dolce & Gabbana",
];

const plain = (s: string) => slugify(s);

/** Si falta la marca, la toma del inicio del nombre ("New Balance 530" → "New Balance"). Si ya hay marca, la respeta. */
export function inferBrand(brand: string | undefined, name: string, extra: string[] = []): string {
  const own = (brand ?? "").trim();
  if (own) return own;
  const n = plain(name);
  // primero las más largas, para que "Dolce & Gabbana" o "New Balance" ganen a una palabra suelta
  const hit = [...new Set([...KNOWN_BRANDS, ...extra])].filter(Boolean).sort((a, b) => b.length - a.length).find((b) => {
    const k = plain(b);
    return n === k || n.startsWith(k + "-");
  });
  return hit ?? "";
}

/** Valida un producto; devuelve el mensaje de error o null. */
export function validateProduct(p: ProductInput): string | null {
  if (p.name.trim().length < 2) return "El nombre es muy corto.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)) return "El enlace (slug) solo admite minúsculas, números y guiones.";
  if (!p.sku.trim()) return "Falta la referencia (SKU).";
  if (!(p.category in CATEGORY_LABEL)) return "Categoría inválida.";
  if (!(p.gender in GENDER_LABEL)) return "Género inválido.";
  if (!/^#[0-9a-fA-F]{6}$/.test(p.color_hex)) return "El color debe ser un hexadecimal como #E8A92A.";
  if (!Number.isFinite(p.price_cop) || p.price_cop < 0) return "Precio inválido.";
  if (p.sale_price_cop !== null && (!Number.isFinite(p.sale_price_cop) || p.sale_price_cop >= p.price_cop || p.sale_price_cop < 0))
    return "El precio de oferta debe ser menor al precio normal.";
  if (!["draft", "active", "archived"].includes(p.status)) return "Estado inválido.";
  for (const s of p.sizes) if (!(s.size >= 20 && s.size <= 50) || !Number.isInteger(s.stock) || s.stock < 0) return "Talla o stock inválido.";
  return null;
}

export const SIZE_LIST = SIZES;
export const emptyProduct = (): ProductInput => ({
  slug: "", sku: "", brand: "", name: "", category: "lifestyle", gender: "unisex", color_name: "", color_group: "", color_hex: "#999999",
  price_cop: 0, sale_price_cop: null, is_new: true, bestseller: false, description: "", status: "draft", images: [],
  sizes: SIZES.map((size) => ({ size, stock: 0 })),
});

/* ===== Reglas de ingreso completo (inventario) ===== */
export const MIN_PRICE = 20000;

type Completable = Omit<ProductInput, "gender" | "category" | "sizes"> & { gender: string; category: string; sizes: { size: number; stock: number }[] };
export type Check = { key: string; label: string; ok: boolean };

/**
 * Requisitos para tener una referencia en la tienda: marca, nombre, género, estilo, precio, referencia y foto.
 * La descripción y el color son opcionales. Las tallas con unidades solo se exigen al ingresar una referencia nueva (opts.stock).
 */
export function completeness(p: Completable, opts: { stock?: boolean } = {}): Check[] {
  const list: Check[] = [
    { key: "brand", label: "Marca", ok: inferBrand(p.brand, p.name).length >= 2 },
    { key: "name", label: "Nombre del modelo (mínimo 3 letras)", ok: p.name.trim().length >= 3 },
    { key: "gender", label: "Género (hombre, mujer o unisex)", ok: p.gender in GENDER_LABEL },
    { key: "category", label: "Estilo (lifestyle, running, botas o retro)", ok: p.category in CATEGORY_LABEL },
    { key: "price", label: `Precio (desde ${MIN_PRICE.toLocaleString("es-CO")} COP)`, ok: Number.isFinite(p.price_cop) && p.price_cop >= MIN_PRICE },
    { key: "sale", label: "Precio de oferta menor al precio normal", ok: p.sale_price_cop === null || (p.sale_price_cop > 0 && p.sale_price_cop < p.price_cop) },
    { key: "sku", label: "Referencia (SKU)", ok: p.sku.trim().length >= 3 },
  ];
  if (opts.stock) list.push({ key: "sizes", label: "Al menos una talla con unidades disponibles", ok: p.sizes.some((s) => s.stock > 0) });
  list.push({ key: "photo", label: "Al menos una foto", ok: p.images.length >= 1 });
  return list;
}

export const missingFields = (p: Completable) => completeness(p).filter((c) => !c.ok).map((c) => c.label);

/** Carpeta de fotos en el bucket "catalog": catalogo/marca/género/modelo (la misma estructura que public/catalogo). */
export const brandSlug = (b: string) => slugify(b) || "sin-marca";
export const photoFolder = (p: { brand: string; gender: string; slug: string }) =>
  `catalogo/${brandSlug(p.brand)}/${p.gender || "unisex"}/${p.slug || "producto"}`;
/** Nombre de la foto n: "n.webp"; si ya existe, "n-<marca de tiempo>.webp" para no servir la foto vieja desde caché. */
export const photoName = (n: number, taken: Set<string>) => (taken.has(`${n}.webp`) ? `${n}-${Date.now().toString(36)}.webp` : `${n}.webp`);
