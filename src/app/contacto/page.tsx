import type { Metadata } from "next";
import { STORE } from "@/lib/config";

export const metadata: Metadata = { title: "Contacto" };

export default function ContactoPage() {
  const wa = `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent("Hola, tengo una pregunta sobre los tenis.")}`;
  return (
    <div className="container-x py-10 md:py-14 max-w-2xl">
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Contacto</h1>
      <p className="mt-3 text-ink-soft">Atendemos por WhatsApp. Escríbenos y un asesor te responde.</p>
      <div className="mt-8 flex flex-col sm:flex-row gap-3">
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa">Escribir por WhatsApp</a>
        <a href={STORE.instagram} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Instagram {STORE.instagramHandle}</a>
      </div>
      <p className="mt-8 text-muted text-sm">{STORE.city}. Horario de ejemplo: lunes a sábado, 9 a. m. a 7 p. m.</p>
    </div>
  );
}
