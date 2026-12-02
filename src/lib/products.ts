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

export const SIZE_GUIDE: { col: number; us: string; eu: number; cm: number }[] = [
  { col: 35, us: "4 / 5.5", eu: 35.5, cm: 22.5 },
  { col: 36, us: "5 / 6.5", eu: 36.5, cm: 23 },
  { col: 37, us: "5.5 / 7", eu: 37.5, cm: 23.5 },
  { col: 38, us: "6 / 7.5", eu: 38.5, cm: 24 },
  { col: 39, us: "7 / 8.5", eu: 39.5, cm: 25 },
  { col: 40, us: "8 / 9.5", eu: 40.5, cm: 26 },
  { col: 41, us: "9 / 10.5", eu: 41.5, cm: 26.5 },
  { col: 42, us: "9.5 / 11", eu: 42.5, cm: 27 },
  { col: 43, us: "10.5 / 12", eu: 43.5, cm: 28 },
  { col: 44, us: "11 / 12.5", eu: 44.5, cm: 28.5 },
];

export const CATEGORY_LABEL: Record<Category, string> = {
  lifestyle: "Lifestyle",
  running: "Running",
  botas: "Botas",
  retro: "Retro",
};
export const GENDER_LABEL: Record<Gender, string> = { hombre: "Hombre", mujer: "Mujer", unisex: "Unisex" };

export const finalPrice = (p: Product) => p.salePrice ?? p.price;
