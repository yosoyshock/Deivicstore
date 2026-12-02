import OrderRow, { type OrderView } from "@/components/admin/OrderRow";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export default async function PedidosPage() {
  await connection(); // se renderiza en cada visita (depende de la sesión)
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(name, sku, color_name, size, qty, unit_price_cop)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return <p className="text-danger font-semibold">No se pudieron leer los pedidos: {error.message}</p>;
  const rows = data as OrderView[];
  return (
    <div>
      <h1 className="text-2xl font-extrabold">Pedidos <span className="text-muted font-semibold">({rows.length})</span></h1>
      {rows.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-concrete p-8 text-center">Todavía no hay pedidos. Aparecen aquí cuando un cliente cierra su bolsa por WhatsApp.</p>
      ) : (
        <div className="mt-6 space-y-4">{rows.map((o) => <OrderRow key={o.id} o={o} />)}</div>
      )}
    </div>
  );
}
