"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateOrder } from "@/app/admin/actions";
import { cop } from "@/lib/config";

export type OrderView = {
  id: string; number: number; customer_name: string; phone: string; city: string; neighborhood: string | null; address: string;
  notes: string | null; payment_pref: string; total_cop: number; status: string; admin_notes: string | null; created_at: string;
  order_items: { name: string; sku: string; color_name: string; size: number; qty: number; unit_price_cop: number }[];
};

const STATUSES = ["nuevo", "confirmado", "pagado", "enviado", "entregado", "cancelado"];

export default function OrderRow({ o }: { o: OrderView }) {
  const router = useRouter();
  const [status, setStatus] = useState(o.status);
  const [notes, setNotes] = useState(o.admin_notes ?? "");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const wa = `https://wa.me/57${o.phone}?text=${encodeURIComponent(`Hola ${o.customer_name}, te escribimos de Deivic Store por tu pedido #${o.number}.`)}`;

  const save = async () => {
    setBusy(true);
    setMsg("");
    const r = await updateOrder(o.id, status, notes);
    setBusy(false);
    setMsg(r.ok ? "Guardado" : r.error);
    if (r.ok) router.refresh();
  };

  return (
    <article className="rounded-2xl border border-line p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-extrabold text-lg">Pedido #{o.number} <span className="text-muted font-semibold text-sm">· {new Date(o.created_at).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}</span></h2>
        <p className="font-extrabold">{cop(o.total_cop)}</p>
      </div>
      <div className="mt-3 grid md:grid-cols-2 gap-4 text-sm">
        <div>
          <p className="font-bold">{o.customer_name}</p>
          <p>{o.phone} · <a href={wa} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">Abrir WhatsApp</a></p>
          <p>{o.address}{o.neighborhood ? `, ${o.neighborhood}` : ""} · {o.city}</p>
          <p className="text-muted">Pago: {o.payment_pref}{o.notes ? ` · Nota: ${o.notes}` : ""}</p>
        </div>
        <ul className="space-y-1">
          {o.order_items.map((i, k) => <li key={k}>{i.qty} × {i.name} <span className="text-muted">({i.sku}, {i.color_name}, talla {i.size})</span></li>)}
        </ul>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm font-bold">Estado
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 block h-11 rounded-xl border border-line px-3 bg-paper font-normal capitalize">
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select></label>
        <label className="text-sm font-bold flex-1 min-w-48">Nota interna
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 block h-11 w-full rounded-xl border border-line px-3 bg-paper font-normal" /></label>
        <button onClick={save} disabled={busy} className="btn btn-primary !min-h-11">{busy ? "…" : "Guardar"}</button>
        {msg && <span role="status" className="text-sm font-semibold">{msg}</span>}
      </div>
      <p className="mt-2 text-xs text-muted">Al pasar a “confirmado” o “pagado” el stock baja solo; si se cancela, vuelve.</p>
    </article>
  );
}
