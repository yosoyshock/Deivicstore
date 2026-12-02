import { notFound } from "next/navigation";
import { connection } from "next/server";
import ProductForm from "@/components/admin/ProductForm";
import { SIZE_LIST, type ProductInput } from "@/lib/admin-types";
import type { ProductRow } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";

export default async function EditarProducto({ params }: PageProps<"/admin/productos/[id]">) {
  await connection(); // se renderiza en cada visita (depende de la sesión)
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*, product_images(path, position), product_sizes(size, stock)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const r = data as ProductRow;
  const initial: ProductInput = {
    id: r.id,
    slug: r.slug,
    sku: r.sku,
    brand: r.brand ?? "",
    name: r.name,
    category: r.category,
    gender: r.gender,
    color_name: r.color_name,
    color_group: r.color_group,
    color_hex: r.color_hex,
    price_cop: Number(r.price_cop),
    sale_price_cop: r.sale_price_cop ? Number(r.sale_price_cop) : null,
    is_new: r.is_new,
    bestseller: r.bestseller,
    description: r.description,
    status: r.status,
    images: [...(r.product_images ?? [])].sort((a, b) => a.position - b.position).map((i) => i.path),
    sizes: SIZE_LIST.map((size) => ({ size, stock: (r.product_sizes ?? []).find((s) => Number(s.size) === size)?.stock ?? 0 })),
  };
  return <ProductForm initial={initial} />;
}
