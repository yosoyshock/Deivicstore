"use client";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { useActiveSeason } from "./hooks";
import type { SeasonTheme } from "./types";

/** Ranuras de decoración. El sitio solo conoce estas cuatro; cada temporada decide qué pone en ellas. */

/** La temporada activa, salvo en el panel de administración. */
function useDecorTheme(): SeasonTheme | null {
  const theme = useActiveSeason();
  const path = usePathname();
  return path.startsWith("/admin") ? null : theme;
}

/** Capa fija sobre toda la página. Va una vez en el layout. */
export function SeasonOverlay() {
  const theme = useDecorTheme();
  const Overlay = theme?.Overlay;
  return theme && Overlay ? <Overlay theme={theme} /> : null;
}

/** Franja bajo la cabecera (dentro de la cabecera). */
function HeaderBandInner({ hidden = false }: { hidden?: boolean }) {
  const theme = useDecorTheme();
  const Band = theme?.HeaderBand;
  return theme && Band ? <Band theme={theme} hidden={hidden} /> : null;
}

/** Decoración sobre el borde del pie de página (dentro del `<footer className="relative">`). */
function FooterDecorInner() {
  const theme = useDecorTheme();
  const Decor = theme?.FooterDecor;
  return theme && Decor ? <Decor theme={theme} /> : null;
}

/** Logo de la cabecera: el de la temporada si lo tiene, si no el normal (public/logo.webp). */
export function SeasonLogo() {
  const theme = useActiveSeason();
  const logo = theme?.logo ?? { src: "/logo.webp", width: 720, height: 535 };
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo.src} alt="" width={logo.width} height={logo.height} decoding="async" className="block w-full h-auto" />
  );
}

export function SeasonHeaderBand(props: { hidden?: boolean }) {
  return <Suspense fallback={null}><HeaderBandInner {...props} /></Suspense>;
}

export function SeasonFooterDecor() {
  return <Suspense fallback={null}><FooterDecorInner /></Suspense>;
}
