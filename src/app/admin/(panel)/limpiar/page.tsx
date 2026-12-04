import { fetchAll } from "@/lib/fetch-all";
import { connection } from "next/server";
import CleanupReview, { type CleanItem } from "@/components/admin/CleanupReview";
import { imageUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

type Raw = {
  id: string; sku: string; brand: string | null; name: string; gender: string; price_cop: number; status: string;
  product_images: { path: string; position: number }[];
};

export default async function Limpiar() {
  await connection();
  const supabase = await createClient();
  const { data, error } = await fetchAll<unknown>((a, b) => supabase
    .from("products")
    .select("id, sku, brand, name, gender, price_cop, status, product_images(path, position)")
    .order("brand", { ascending: true })
    .order("name", { ascending: true })
    .order("sku", { ascending: true })
    .range(a, b));
  if (error) return <p className="text-danger font-semibold">No se pudo leer el catálogo: {error.message}</p>;

  const items: CleanItem[] = (data as unknown as Raw[]).map((r) => ({
    id: r.id, sku: r.sku, brand: r.brand ?? "", name: r.name, gender: r.gender, price: Number(r.price_cop), status: r.status,
    images: [...r.product_images].sort((a, b) => a.position - b.position).map((i) => imageUrl(i.path)),
  }));
  return <CleanupReview items={items} />;
}
