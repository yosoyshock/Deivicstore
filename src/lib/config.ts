export const STORE = {
  name: "Deivic Store",
  instagram: "https://www.instagram.com/deivicstore.co/",
  instagramHandle: "@deivicstore.co",
  city: "Bogotá, Colombia",
  // Número de WhatsApp con indicativo, sin + ni espacios. Se cambia en web/.env.local
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP ?? "573000000000",
  whatsappIsPlaceholder: !process.env.NEXT_PUBLIC_WHATSAPP,
};

export const PAYMENT_OPTIONS = [
  { id: "transferencia", label: "Transferencia bancaria", hint: "Bancolombia o Davivienda" },
  { id: "nequi", label: "Nequi", hint: "Te enviamos el número por WhatsApp" },
  { id: "daviplata", label: "Daviplata", hint: "Te enviamos el número por WhatsApp" },
  { id: "link", label: "Link de pago", hint: "Tarjeta crédito o débito" },
  { id: "contraentrega", label: "Contraentrega", hint: "Solo Bogotá", onlyBogota: true },
] as const;

export const cop = (n: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);
