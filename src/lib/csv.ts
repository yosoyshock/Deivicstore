import { SIZE_LIST, inferBrand, slugify, validateProduct, type ProductInput } from "./admin-types";
import type { Category, Gender } from "./products";

export const CSV_COLUMNS = [
  "SKU", "Marca / línea", "Nombre", "Género", "Estilo", "Color", "Grupo de color", "Tono (hex)", "Precio", "Precio promo",
  "Nuevo", "Más pedido", "Estado", "Descripción", "T35 … T44", "Fotos",
] as const;

/** Lee CSV (separador , o ;) con comillas. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^﻿/, "");
  const first = clean.split(/\r?\n/, 1)[0] ?? "";
  const delim = (first.match(/;/g)?.length ?? 0) >= (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (q) {
      if (c === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

const yes = (v: string) => ["si", "sí", "s", "1", "true", "x", "yes"].includes(v.trim().toLowerCase());
const norm = (h: string) => slugify(String(h)).replace(/-/g, "_");

const ALIASES: Record<string, string[]> = {
  sku: ["sku", "referencia"],
  marca: ["marca", "marca_linea", "linea"],
  nombre: ["nombre", "producto"],
  genero: ["genero"],
  estilo: ["estilo", "categoria"],
  color: ["color"],
  grupo_color: ["grupo_color", "grupo_de_color"],
  tono_hex: ["tono_hex", "tono", "hex"],
  precio: ["precio"],
  precio_oferta: ["precio_oferta", "precio_promo", "oferta"],
  nuevo: ["nuevo"],
  mas_vendido: ["mas_vendido", "mas_pedido"],
  descripcion: ["descripcion"],
  estado: ["estado"],
  tallas: ["tallas"],
  fotos: ["fotos", "fotos_enlaces_separados_por"],
};

export type ParsedRow = { line: number; product: ProductInput; error: string | null };

export function rowsToProducts(rows: string[][]): { items: ParsedRow[]; headerError?: string } {
  if (rows.length < 2) return { items: [], headerError: "El archivo no tiene productos." };
  const header = rows[0].map(norm);
  const col = (name: string) => {
    for (const a of ALIASES[name] ?? [name]) {
      const i = header.indexOf(a);
      if (i >= 0) return i;
    }
    return -1;
  };
  for (const need of ["sku", "nombre", "precio"]) if (col(need) < 0) return { items: [], headerError: `Falta la columna “${need}”.` };

  // columnas de talla: T35, T36, T37_5 ...
  const sizeCols = header
    .map((h, i) => ({ m: h.match(/^t(\d{2})(?:_(\d))?$/), i }))
    .filter((x) => x.m)
    .map((x) => ({ size: Number(x.m![1] + (x.m![2] ? "." + x.m![2] : "")), i: x.i }));

  const items: ParsedRow[] = rows
    .slice(1)
    .filter((r) => r.some((c) => String(c ?? "").trim() !== ""))
    .map((r, idx) => {
      const g = (name: string) => (col(name) >= 0 ? String(r[col(name)] ?? "").trim() : "");
      const num = (v: string) => Number(v.replace(/[^\d]/g, "")) || 0;
      const estado = g("estado").toLowerCase();
      const sizeMap = new Map<number, number>();
      for (const sc of sizeCols) {
        const raw = String(r[sc.i] ?? "").trim();
        if (raw !== "") sizeMap.set(sc.size, Number(raw));
      }
      const legacy = g("tallas");
      if (legacy)
        for (const t of legacy.split(/[|,]/).map((x) => x.trim()).filter(Boolean)) {
          const [sz, k] = t.split(":");
          sizeMap.set(Number(sz.replace(",", ".")), Number(k ?? 0));
        }
      const color = g("color");
      const nombre = g("nombre");
      const product: ProductInput = {
        slug: slugify(`${nombre} ${color} ${g("sku")}`),
        sku: g("sku"),
        brand: inferBrand(g("marca"), nombre),
        name: nombre,
        category: (g("estilo").toLowerCase() || "lifestyle") as Category,
        gender: (g("genero").toLowerCase() || "unisex") as Gender,
        color_name: color || "Único",
        color_group: (g("grupo_color") || color.split("/")[0] || "otro").trim().toLowerCase(),
        color_hex: g("tono_hex") || "#999999",
        price_cop: num(g("precio")),
        sale_price_cop: g("precio_oferta") ? num(g("precio_oferta")) : null,
        is_new: yes(g("nuevo")),
        bestseller: yes(g("mas_vendido")),
        description: g("descripcion"),
        status: estado === "publicado" || estado === "active" ? "active" : estado === "archivado" ? "archived" : "draft",
        images: g("fotos").split("|").map((x) => x.trim()).filter(Boolean),
        sizes: SIZE_LIST.map((size) => ({ size, stock: sizeMap.get(size) ?? 0 })),
      };
      for (const [size, stock] of sizeMap) if (!SIZE_LIST.includes(size)) product.sizes.push({ size, stock });
      let error = validateProduct(product);
      if (!error && [...sizeMap.values()].some((v) => !Number.isInteger(v) || v < 0)) error = "El stock de cada talla debe ser un número entero (0 o más).";
      return { line: idx + 2, product, error };
    });
  return { items };
}
