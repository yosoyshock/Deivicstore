import { connection } from "next/server";
import InventoryForm from "@/components/admin/InventoryForm";
import { createClient } from "@/lib/supabase/server";

export default async function NuevaReferencia() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("brand, sku").limit(2000);
  const brands = Array.from(new Set((data ?? []).map((r: { brand: string | null; sku: string }) => (r.brand ?? "").trim()).filter(Boolean))).sort();
  const skus = (data ?? []).map((r: { sku: string }) => r.sku);
  return <InventoryForm brands={brands} skus={skus} />;
}
