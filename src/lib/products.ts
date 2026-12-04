// Tipos y constantes de la tienda. Los productos viven en Supabase (ver lib/catalog.ts).
export type Gender = "hombre" | "mujer" | "unisex";
export type Category = "lifestyle" | "running" | "botas" | "retro";

export type Product = {
  id?: string;
  status?: "draft" | "active" | "archived";
  slug: string;
  sku: string;
  brand?: string; // marca o línea (texto libre)
  name: string;
  category: Category;
  gender: Gender;
  colorName: string;
  colorGroup: string;
  colorHex: string;
  price: number; // COP, IVA y envío incluidos
  salePrice?: number;
  isNew?: boolean;
  bestseller?: boolean;
  images: string[];
  description: string;
  sizesOut: number[]; // tallas agotadas
};

export const SIZES = [35, 36, 37, 38, 39, 40, 41, 42, 43, 44];

export type SizeRow = { eur: number; col: number; us: string; cm: string };

// Equivalencias EUR → Colombia: las de la tienda (guía de tallas oficial).
// US y cm: aproximados (convención Nike/Adidas), pueden variar según la marca.
export const SIZE_GUIDE_HOMBRES: SizeRow[] = [
  { eur: 40, col: 38, us: "7", cm: "25" },
  { eur: 41, col: 39, us: "8", cm: "26" },
  { eur: 42, col: 40, us: "8.5", cm: "26.5" },
  { eur: 43, col: 41, us: "9.5", cm: "27.5" },
  { eur: 44, col: 42, us: "10", cm: "28" },
];

export const SIZE_GUIDE_MUJERES: SizeRow[] = [
  { eur: 36, col: 35, us: "5.5", cm: "22.5" },
  { eur: 37, col: 36, us: "6", cm: "23" },
  { eur: 38, col: 37, us: "7", cm: "24" },
  { eur: 39, col: 38, us: "8", cm: "25" },
];

export const CATEGORY_LABEL: Record<Category, string> = {
  lifestyle: "Lifestyle",
  running: "Running",
  botas: "Botas",
  retro: "Retro",
};
export const GENDER_LABEL: Record<Gender, string> = { hombre: "Hombre", mujer: "Mujer", unisex: "Unisex" };

export const finalPrice = (p: Product) => p.salePrice ?? p.price;
