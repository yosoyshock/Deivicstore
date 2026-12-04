/**
 * Cargador de imágenes de next/image.
 * Las fotos .webp que sube el Panel a Supabase ya vienen reducidas (máx. 1400 px), así que se sirven directo desde Supabase:
 * no gastan la cuota gratuita de optimización de Vercel (si se agota, las fotos nuevas dan error 402 y no se ven).
 * El resto (logo, fotos jpg antiguas, /public) sigue pasando por el optimizador de siempre.
 */
export default function loader({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  if (/^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\/.+\.webp(\?|$)/.test(src)) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality || 75}`;
}
