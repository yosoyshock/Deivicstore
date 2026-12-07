"use client";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { useStore } from "@/components/CartProvider";

export default function FavoritosPage() {
  const { favorites, ready, getProduct } = useStore();
  const list = favorites.map((s) => getProduct(s)).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <div className="container-x py-8 md:py-12">
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Favoritos</h1>
      {!ready ? null : list.length === 0 ? (
        <div className="mt-8 rounded-2xl bg-concrete p-10 text-center">
          <p className="font-extrabold text-xl">Aún no guardas ningún par</p>
          <p className="text-muted mt-2">Toca el corazón en los tenis que te gusten y los verás aquí.</p>
          <Link href="/tenis" className="btn btn-primary mt-5">Ver tenis</Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-8 md:gap-x-5">
          {list.map((p) => <ProductCard key={p.slug} p={p} />)}
        </div>
      )}
    </div>
  );
}
