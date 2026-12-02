"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CatalogSource } from "@/lib/catalog";
import { finalPrice, type Product } from "@/lib/products";

export type CartLine = { slug: string; size: number; qty: number };

type Ctx = {
  products: Product[];
  source: CatalogSource;
  getProduct: (slug: string) => Product | undefined;
  lines: CartLine[];
  favorites: string[];
  count: number;
  total: number;
  add: (slug: string, size: number) => void;
  setQty: (slug: string, size: number, qty: number) => void;
  remove: (slug: string, size: number) => void;
  clear: () => void;
  toggleFav: (slug: string) => void;
  ready: boolean;
};
const C = createContext<Ctx | null>(null);
export const useStore = () => {
  const v = useContext(C);
  if (!v) throw new Error("CartProvider missing");
  return v;
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function CartProvider({
  children,
  products,
  source,
}: {
  children: React.ReactNode;
  products: Product[];
  source: CatalogSource;
}) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hidratar desde localStorage tras montar
    setLines(load<CartLine[]>("ds.cart", []));
    setFavorites(load<string[]>("ds.favs", []));
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem("ds.cart", JSON.stringify(lines));
      localStorage.setItem("ds.favs", JSON.stringify(favorites));
    } catch {}
  }, [lines, favorites, ready]);

  const bySlug = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products]);
  const getProduct = useCallback((slug: string) => bySlug.get(slug), [bySlug]);

  const add = useCallback((slug: string, size: number) => {
    setLines((ls) => {
      const i = ls.findIndex((l) => l.slug === slug && l.size === size);
      if (i >= 0) return ls.map((l, j) => (j === i ? { ...l, qty: Math.min(l.qty + 1, 5) } : l));
      return [...ls, { slug, size, qty: 1 }];
    });
  }, []);
  const setQty = useCallback((slug: string, size: number, qty: number) => {
    setLines((ls) => ls.map((l) => (l.slug === slug && l.size === size ? { ...l, qty: Math.max(1, Math.min(5, qty)) } : l)));
  }, []);
  const remove = useCallback((slug: string, size: number) => {
    setLines((ls) => ls.filter((l) => !(l.slug === slug && l.size === size)));
  }, []);
  const clear = useCallback(() => setLines([]), []);
  const toggleFav = useCallback((slug: string) => {
    setFavorites((f) => (f.includes(slug) ? f.filter((s) => s !== slug) : [...f, slug]));
  }, []);

  const value = useMemo<Ctx>(() => {
    const valid = lines.filter((l) => bySlug.has(l.slug));
    const count = valid.reduce((n, l) => n + l.qty, 0);
    const total = valid.reduce((n, l) => n + finalPrice(bySlug.get(l.slug)!) * l.qty, 0);
    return { products, source, getProduct, lines: valid, favorites, count, total, add, setQty, remove, clear, toggleFav, ready };
  }, [products, source, getProduct, lines, bySlug, favorites, add, setQty, remove, clear, toggleFav, ready]);

  return <C.Provider value={value}>{children}</C.Provider>;
}
