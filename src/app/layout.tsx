import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import CartProvider from "@/components/CartProvider";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Marquee from "@/components/Marquee";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import { getCatalog } from "@/lib/catalog";
import { STORE } from "@/lib/config";
import { SeasonOverlay } from "@/seasons/Slots";

const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap" });

export const metadata: Metadata = {
  title: { default: STORE.name, template: `%s | ${STORE.name}` },
  description: "Envío gratis a todo el país. Pide por WhatsApp.",
};
export const viewport: Viewport = { themeColor: "#111111" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { products, source } = await getCatalog();
  return (
    <html lang="es-CO" className={montserrat.variable}>
      <body className="min-h-dvh flex flex-col">
        <CartProvider products={products} source={source}>
          <Marquee />
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <WhatsAppFloat />
          <Suspense fallback={null}><SeasonOverlay /></Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
