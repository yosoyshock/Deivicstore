import { fetchAll } from "@/lib/fetch-all";
import { connection } from "next/server";
import InventoryManager, { type InvRow } from "@/components/admin/InventoryManager";
import { missingFields } from "@/lib/admin-types";
import { imageUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

type Raw = {
  id: string; slug: string; sku: string; brand: string | null; name: string; category: string; gender: string; color_name: string;
  color_group: string; color_hex: string; price_cop: number; sale_price_cop: number | null; description: string | null; is_new: boolean;
  bestseller: boolean; status: "active" | "draft" | "archived";
  product_images: { path: string; position: number }[]; product_sizes: { size: number; stock: number }[];
};

export default async function Inventario() {
  await connection(); // depende de la sesión
  const supabase = await createClient();
  const { data, error } = await fetchAll<unknown>((a, b) => supabase
    .from("products")
    .select("id, slug, sku, brand, name, category, gender, color_name, color_group, color_hex, price_cop, sale_price_cop, description, is_new, bestseller, status, product_images(path, position), product_sizes(size, stock)")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(a, b));
  if (error) return <p className="text-danger font-semibold">No se pudo leer el inventario: {error.message}</p>;

  const rows: InvRow[] = (data as unknown as Raw[]).map((r) => {
    const imgs = [...r.product_images].sort((a, b) => a.position - b.position).map((i) => i.path);
    const sizes = r.product_sizes.map((s) => ({ size: Number(s.size), stock: s.stock }));
    const missing = missingFields({
      slug: r.slug, sku: r.sku, brand: r.brand ?? "", name: r.name, category: r.category, gender: r.gender, color_name: r.color_name,
      color_group: r.color_group, color_hex: r.color_hex, price_cop: Number(r.price_cop),
      sale_price_cop: r.sale_price_cop === null ? null : Number(r.sale_price_cop), is_new: r.is_new, bestseller: r.bestseller,
      description: r.description ?? "", status: r.status, images: imgs, sizes,
    });
    return {
      id: r.id, name: r.name, brand: r.brand ?? "", gender: r.gender, category: r.category, sku: r.sku, price: Number(r.price_cop),
      sale: r.sale_price_cop === null ? null : Number(r.sale_price_cop), status: r.status,
      image: imgs[0] ? imageUrl(imgs[0]) : "/logo1.png", stock: sizes.reduce((n, s) => n + s.stock, 0), missing,
    };
  });

  return <InventoryManager initial={rows} />;
}
