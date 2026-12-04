import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import ProductView from "@/components/ProductView";
import { getCatalog } from "@/lib/catalog";

/** Solo se pre-generan los más nuevos (el catálogo viene ordenado del más nuevo al más viejo); el resto se arma en la primera visita y queda en caché. Así el deploy no crece con el catálogo. */
const PRERENDER = 150;

export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.length ? products.slice(0, PRERENDER).map((p) => ({ slug: p.slug })) : [{ slug: "sin-productos" }];
}

export async function generateMetadata({ params }: PageProps<"/t/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { products } = await getCatalog();
  const p = products.find((x) => x.slug === slug);
  return p ? { title: p.name, description: `${p.name} en ${p.colorName}. Envío gratis.` } : {};
}

export default async function ProductPage({ params }: PageProps<"/t/[slug]">) {
  const { slug } = await params;
  const { products } = await getCatalog();
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();
  const related = products.filter((x) => x.slug !== p.slug && (x.category === p.category || x.gender === p.gender)).slice(0, 4);
  return (
    <>
      <ProductView p={p} />
      <section className="container-x mt-16" aria-labelledby="rel">
        <h2 id="rel" className="text-2xl font-extrabold tracking-tight">También te puede gustar</h2>
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-8 md:gap-x-5">
          {related.map((r) => <ProductCard key={r.slug} p={r} />)}
        </div>
      </section>
    </>
  );
}
