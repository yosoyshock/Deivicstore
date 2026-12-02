/**
 * FUENTE ÚNICA DE IMÁGENES TEMPORALES DE LA PORTADA.
 *
 * Todas están en tu proyecto, en public/brand/placeholders/. Para cambiar una imagen basta con
 * SOBRESCRIBIR el archivo con la tuya, con el mismo nombre (o apuntar la ruta de abajo a otro archivo).
 *
 *   public/brand/placeholders/
 *     banner.jpg                      ← banner de la portada (16:9, ancho completo; ideal ≥ 1900 px de ancho)
 *     productos/producto-NN-principal.jpg y producto-NN-hover.jpg   ← tarjetas de los carruseles (8 pares)
 *     estilos/estilo-NN.jpg           ← fichas de "Escoge tu estilo" (6)
 *
 * IMPORTANTE: estas imágenes son de prueba y NO son nuestras (vienen de un sitio de terceros).
 * No se deben publicar: reemplázalas todas antes de salir a producción.
 *
 * Interruptores:
 *   USE_PLACEHOLDER_IMAGES = false → los carruseles usan las fotos del catálogo (public/catalogo) en vez de estas.
 *   USE_PLACEHOLDER_HERO   = false → el banner usa la foto del catálogo en vez de banner.jpg.
 */
export const USE_PLACEHOLDER_IMAGES = false; // carruseles: usan las fotos del catálogo (public/catalogo)
export const USE_PLACEHOLDER_HERO = true; // banner de la portada: banner.jpg hasta tener el propio

const P = "/brand/placeholders";
const pair = (n: number): [string, string] => {
  const id = String(n).padStart(2, "0");
  return [`${P}/productos/producto-${id}-principal.jpg`, `${P}/productos/producto-${id}-hover.jpg`];
};

/** Pares [principal, hover] para las tarjetas de producto de los carruseles. */
export const PLACEHOLDER_PRODUCT_IMAGES: [string, string][] = [1, 2, 3, 4, 5, 6, 7, 8].map(pair);

/** Imágenes para las fichas de "Escoge tu estilo" del carrusel. */
export const PLACEHOLDER_STYLE_IMAGES: string[] = [1, 2, 3, 4, 5, 6].map((n) => `${P}/estilos/estilo-${String(n).padStart(2, "0")}.jpg`);

/** Banner principal de la portada (16:9, ancho completo). */
export const PLACEHOLDER_HERO = `${P}/banner.jpg`;

export const pickHeroImage = (own: string): string => (USE_PLACEHOLDER_HERO ? PLACEHOLDER_HERO : own);

export const pickProductImages = (index: number, own: string[]): [string, string | undefined] => {
  if (!USE_PLACEHOLDER_IMAGES) return [own[0], own[1]];
  const pair = PLACEHOLDER_PRODUCT_IMAGES[index % PLACEHOLDER_PRODUCT_IMAGES.length];
  return [pair[0], pair[1]];
};

export const pickStyleImage = (index: number, own: string): string =>
  USE_PLACEHOLDER_IMAGES ? PLACEHOLDER_STYLE_IMAGES[index % PLACEHOLDER_STYLE_IMAGES.length] : own;
