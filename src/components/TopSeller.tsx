"use client";
import { useState } from "react";
import ProductCard from "./ProductCard";
import { CATEGORY_LABEL, type Category, type Product } from "@/lib/products";

/** Pestañas por categoría, como el "Top seller" de las tiendas de calzado minimalistas. */
export default function TopSeller({ products }: { products: Product[] }) {
  const cats = Array.from(new Set(products.map((p) => p.category))) as Category[];
  const tabs: { id: "todos" | Category; label: string }[] = [{ id: "todos", label: "Todos" }, ...cats.map((c) => ({ id: c, label: CATEGORY_LABEL[c] }))];
  const [tab, setTab] = useState<"todos" | Category>("todos");
  const list = (tab === "todos" ? products : products.filter((p) => p.category === tab)).slice(0, 4);
  return (
    <div>
      <div role="tablist" aria-label="Categorías" className="mt-8 flex justify-center gap-2 md:gap-6 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-3 text-[12px] font-medium tracking-[0.2em] uppercase whitespace-nowrap -mb-px border-b transition-colors ${tab === t.id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-12 md:gap-x-6">
        {list.map((p) => <ProductCard key={p.slug} p={p} />)}
      </div>
    </div>
  );
}
