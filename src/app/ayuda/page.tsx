import type { Metadata } from "next";
import Link from "next/link";
import SizeGuide from "@/components/SizeGuide";

export const metadata: Metadata = { title: "Ayuda y envíos" };

// TEXTOS DE EJEMPLO: revisar y ajustar con las políticas reales de la tienda antes de publicar.
const SECTIONS = [
  { id: "envios", title: "Envíos", body: ["El envío es gratis a todo el país.", "Cuando despachemos tu pedido te enviamos la guía por WhatsApp."] },
  { id: "pagos", title: "Formas de pago", body: ["Cerramos cada pedido por WhatsApp. Te confirmamos disponibilidad y los datos de pago.", "Aceptamos transferencia bancaria, Nequi, Daviplata y link de pago con tarjeta.", "Contraentrega disponible solo en Bogotá."] },
  { id: "cambios", title: "Cambios y devoluciones", body: ["Puedes pedir cambio de talla dentro de los primeros 5 días después de recibir tu pedido, con los tenis sin uso y en su caja.", "Escríbenos por WhatsApp con tu número de pedido y te decimos cómo hacerlo."] },
];

export default function AyudaPage() {
  return (
    <div className="container-x py-10 md:py-14 max-w-3xl">
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Ayuda y envíos</h1>
      <div className="mt-8 space-y-10">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-32">
            <h2 className="text-xl font-extrabold">{s.title}</h2>
            <div className="mt-3 space-y-2 text-ink-soft leading-relaxed">{s.body.map((t) => <p key={t}>{t}</p>)}</div>
          </section>
        ))}
        <section id="tallas" className="scroll-mt-32">
          <h2 className="text-xl font-extrabold">Guía de tallas</h2>
          <div className="mt-3"><SizeGuide /></div>
        </section>
      </div>
      <Link href="/contacto" className="btn btn-primary mt-10">¿Más dudas? Escríbenos</Link>
    </div>
  );
}
