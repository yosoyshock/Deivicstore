"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/CartProvider";
import { PAYMENT_OPTIONS, STORE, cop } from "@/lib/config";
import { finalPrice } from "@/lib/products";
import { createClient } from "@/lib/supabase/client";
import { claimedPromoCode } from "@/seasons/promo";

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-bold mb-1.5">{label}</label>
      {children}
      {error && <p role="alert" className="text-danger text-sm font-semibold mt-1">{error}</p>}
    </div>
  );
}

export default function CarritoPage() {
  const { lines, total, setQty, remove, clear, ready, getProduct, source } = useStore();
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [f, setF] = useState({ name: "", phone: "", city: "Bogotá", neighborhood: "", address: "", notes: "", pay: "transferencia" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));
  const isBogota = f.city.trim().toLowerCase().replace("á", "a") === "bogota";

  const finish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError("");
    const err: Record<string, string> = {};
    if (f.name.trim().length < 3) err.name = "Escribe tu nombre completo.";
    if (!/^3\d{9}$/.test(f.phone.replace(/\s/g, ""))) err.phone = "Celular colombiano de 10 dígitos, empieza por 3.";
    if (f.city.trim().length < 3) err.city = "Escribe tu ciudad.";
    if (f.address.trim().length < 6) err.address = "Escribe la dirección completa.";
    if (f.pay === "contraentrega" && !isBogota) err.pay = "Contraentrega solo está disponible en Bogotá.";
    setErrors(err);
    if (Object.keys(err).length) return;

    // Se abre la ventana ahora (dentro del clic) para que el navegador no la bloquee.
    const win = window.open("about:blank", "_blank");
    setSending(true);

    // 1) Guardar el pedido en Supabase (el precio lo recalcula la base de datos)
    let orderNumber: number | null = null;
    if (source === "supabase") {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("create_order", {
        p_name: f.name.trim(),
        p_phone: f.phone.replace(/\s/g, ""),
        p_city: f.city.trim(),
        p_neighborhood: f.neighborhood.trim(),
        p_address: f.address.trim(),
        p_notes: f.notes.trim(),
        p_pay: f.pay,
        p_items: lines.map((l) => ({ slug: l.slug, size: l.size, qty: l.qty })),
      });
      if (error) {
        win?.close();
        setSending(false);
        setSendError(/stock/i.test(error.message) ? "Alguna talla ya no tiene stock. Revisa tu carrito o escríbenos por WhatsApp." : "No pudimos guardar el pedido. Intenta de nuevo o escríbenos por WhatsApp.");
        return;
      }
      orderNumber = Number(data);
    }

    // 2) Armar el mensaje de WhatsApp
    const items = lines
      .map((l) => {
        const p = getProduct(l.slug);
        if (!p) return "";
        return `• ${p.name} (${p.sku}) · ${p.colorName} · Talla ${l.size} · x${l.qty} · ${cop(finalPrice(p) * l.qty)}`;
      })
      .filter(Boolean)
      .join("\n");
    const pay = PAYMENT_OPTIONS.find((o) => o.id === f.pay)?.label ?? f.pay;
    const msg = [
      `Hola ${STORE.name}, quiero hacer este pedido${orderNumber ? ` (#${orderNumber})` : ""}:`,
      "",
      items,
      "",
      `Total: ${cop(total)} (envío gratis)`,
      `Pago: ${pay}`,
      "",
      `Nombre: ${f.name.trim()}`,
      `Celular: ${f.phone.trim()}`,
      `Ciudad: ${f.city.trim()}${f.neighborhood ? " · Barrio " + f.neighborhood.trim() : ""}`,
      `Dirección: ${f.address.trim()}`,
      f.notes.trim() ? `Notas: ${f.notes.trim()}` : "",
      claimedPromoCode() ? `Código de descuento: ${claimedPromoCode()}` : "",
    ].filter((x) => x !== "").join("\n");
    const url = `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(msg)}`;
    if (win) win.location.href = url;
    else window.location.href = url;
    setSending(false);
    if (orderNumber) clear();
  };

  if (!ready) return <div className="container-x py-16" aria-busy="true">Cargando tu carrito…</div>;

  if (lines.length === 0)
    return (
      <div className="container-x py-20 text-center">
        <h1 className="text-3xl font-extrabold">Tu carrito está vacío</h1>
        <p className="text-muted mt-2">Escoge tus tenis y vuelve aquí para cerrar el pedido por WhatsApp.</p>
        <Link href="/tenis" className="btn btn-primary mt-6">Ver tenis</Link>
      </div>
    );

  const input = "w-full h-12 rounded-xl border border-line px-4 text-base bg-paper focus:border-ink outline-none";

  return (
    <div className="container-x py-8 md:py-12">
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Tu carrito</h1>
      <div className="mt-8 grid lg:grid-cols-[1.2fr_1fr] gap-10">
        <div>
          <ul className="divide-y divide-line border-y border-line">
            {lines.map((l) => {
              const p = getProduct(l.slug);
              if (!p) return null;
              return (
                <li key={l.slug + l.size} className="flex gap-4 py-5">
                  <Link href={`/t/${p.slug}`} className="relative size-24 md:size-28 shrink-0 overflow-hidden rounded-xl bg-concrete">
                    <Image src={p.images[0]} alt={p.name} fill sizes="112px" className="object-cover" />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-3">
                      <div>
                        <p className="font-bold">{p.name}</p>
                        <p className="text-muted text-sm">{p.colorName} · Talla {l.size}</p>
                      </div>
                      <p className="font-bold">{cop(finalPrice(p) * l.qty)}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center border border-line rounded-full">
                        <button aria-label="Quitar una unidad" onClick={() => setQty(l.slug, l.size, l.qty - 1)} className="size-11 text-lg">−</button>
                        <span className="w-8 text-center font-semibold" aria-live="polite">{l.qty}</span>
                        <button aria-label="Agregar una unidad" onClick={() => setQty(l.slug, l.size, l.qty + 1)} className="size-11 text-lg">+</button>
                      </div>
                      <button onClick={() => remove(l.slug, l.size)} className="text-sm font-bold underline underline-offset-4 min-h-11 px-2">Quitar</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <button onClick={clear} className="mt-4 text-sm text-muted underline underline-offset-4">Vaciar carrito</button>
        </div>

        <form onSubmit={finish} noValidate className="rounded-3xl bg-concrete p-6 md:p-8 h-fit space-y-4">
          <h2 className="text-xl font-extrabold">Cierra tu pedido</h2>
          <Field id="name" label="Nombre completo" error={errors.name}><input id="name" autoComplete="name" className={input} value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field id="phone" label="Celular (WhatsApp)" error={errors.phone}><input id="phone" inputMode="tel" autoComplete="tel-national" placeholder="3001234567" className={input} value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id="city" label="Ciudad" error={errors.city}><input id="city" autoComplete="address-level2" className={input} value={f.city} onChange={(e) => set("city", e.target.value)} /></Field>
            <Field id="nb" label="Barrio"><input id="nb" className={input} value={f.neighborhood} onChange={(e) => set("neighborhood", e.target.value)} /></Field>
          </div>
          <Field id="address" label="Dirección" error={errors.address}><input id="address" autoComplete="street-address" className={input} value={f.address} onChange={(e) => set("address", e.target.value)} /></Field>
          <Field id="notes" label="Notas (opcional)"><input id="notes" className={input} value={f.notes} onChange={(e) => set("notes", e.target.value)} /></Field>

          <fieldset>
            <legend className="text-sm font-bold mb-2">¿Cómo prefieres pagar?</legend>
            <div className="space-y-2">
              {PAYMENT_OPTIONS.map((o) => {
                const off = "onlyBogota" in o && o.onlyBogota && !isBogota;
                return (
                  <label key={o.id} className={`flex items-start gap-3 rounded-xl bg-paper border p-3 ${f.pay === o.id ? "border-ink" : "border-line"} ${off ? "opacity-50" : "cursor-pointer"}`}>
                    <input type="radio" name="pay" className="mt-1 size-4 accent-black" disabled={off} checked={f.pay === o.id} onChange={() => set("pay", o.id)} />
                    <span><span className="font-semibold block">{o.label}</span><span className="text-muted text-sm">{off ? "Solo Bogotá" : o.hint}</span></span>
                  </label>
                );
              })}
            </div>
            {errors.pay && <p role="alert" className="text-danger text-sm font-semibold mt-1">{errors.pay}</p>}
            <p className="text-muted text-xs mt-2">No pagas aquí. Te confirmamos los datos de pago por WhatsApp.</p>
          </fieldset>

          <dl className="border-t border-line pt-4 space-y-1.5 text-[15px]">
            <div className="flex justify-between"><dt>Productos</dt><dd>{cop(total)}</dd></div>
            <div className="flex justify-between"><dt>Envío</dt><dd className="text-ok font-semibold">Gratis</dd></div>
            <div className="flex justify-between text-lg font-extrabold pt-1"><dt>Total</dt><dd>{cop(total)}</dd></div>
          </dl>
          <button type="submit" disabled={sending} className="btn btn-wa w-full">{sending ? "Enviando…" : "Pedir por WhatsApp"}</button>
          {sendError && <p role="alert" className="text-danger text-sm font-semibold">{sendError}</p>}
          {STORE.whatsappIsPlaceholder && <p className="text-xs text-danger font-semibold">Modo prueba: falta configurar el número real de WhatsApp (NEXT_PUBLIC_WHATSAPP).</p>}
        </form>
      </div>
    </div>
  );
}
