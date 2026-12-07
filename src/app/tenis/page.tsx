import type { Metadata } from "next";
import { Suspense } from "react";
import Catalog from "@/components/Catalog";

export const metadata: Metadata = { title: "Todos los tenis" };

async function CatalogFromQuery({ searchParams }: { searchParams: PageProps<"/tenis">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return <Catalog key={JSON.stringify(sp)} initial={{ cat: one(sp.cat), q: one(sp.q), oferta: one(sp.oferta) === "1" }} />;
}

export default function TenisPage({ searchParams }: PageProps<"/tenis">) {
  return (
    <Suspense fallback={<div className="container-x py-16" aria-busy="true">Cargando tenis…</div>}>
      <CatalogFromQuery searchParams={searchParams} />
    </Suspense>
  );
}
