# Temporadas decoradas

Cada temporada (Navidad, Halloween, Día de la Madre...) vive en su propia carpeta y se enciende sola por fechas.
Fuera de temporada no se carga ni se dibuja nada, pero el código y los archivos se conservan para el año siguiente.

```
src/seasons/
  types.ts        # qué es una temporada (SeasonTheme)
  registry.ts     # lista de temporadas registradas  ← aquí se añaden
  resolve.ts      # decide cuál está activa (fecha, NEXT_PUBLIC_SEASON)
  hooks.ts        # useActiveSeason() y la vista previa con ?season=
  Slots.tsx       # las 4 ranuras del sitio: Overlay, HeaderBand, FooterDecor, Logo
  promo.ts        # código de descuento copiado por el cliente → pedido de WhatsApp
  browser.ts      # utilidades de navegador (localStorage seguro, reduced-motion)
  dates.ts        # fechas MM-DD en hora de Bogotá
  seasons.css     # importa el CSS de cada temporada
  navidad/        # una carpeta por temporada
    index.ts      #   la definición: id, fechas, logo, descuento y qué pone en cada ranura
    Overlay.tsx   #   nieve, botones flotantes y cuadro de descuento
    Lights.tsx    #   luces bajo la cabecera
    Gifts.tsx     #   regalos sobre el pie de página
    Snow.tsx      #   nieve que reacciona al scroll y al puntero
    season.css    #   estilos (clases con prefijo propio: xl-, xg-, xmas-)
public/seasons/navidad/logo.webp     # logo de la temporada (el normal es public/logo.webp)
design/seasons/navidad/              # archivos originales (sin optimizar) para rehacer los de public/
```

El resto del sitio **no sabe** qué temporada hay. Solo monta las ranuras:

| Ranura | Dónde está | Qué se puede poner |
|---|---|---|
| `SeasonOverlay` | `app/layout.tsx` | capa fija: nieve, popups, botones flotantes |
| `SeasonHeaderBand` | `components/Header.tsx` | franja bajo la cabecera |
| `SeasonFooterDecor` | `components/Footer.tsx` | decoración sobre el pie de página |
| `SeasonLogo` | `components/Header.tsx` | logo de la cabecera |

## Cómo se activa

Por defecto, **por fechas** (`from` y `until` de cada temporada, "MM-DD", se repiten cada año; pueden cruzar el año).
Se puede forzar con la variable `NEXT_PUBLIC_SEASON` en `web/.env.local`:

| Valor | Efecto |
|---|---|
| `auto` (o sin definir) | por fechas |
| `off` | ninguna decoración, aunque sea temporada |
| `navidad`, `halloween`... | fuerza esa temporada todo el año |

Para **ver una temporada fuera de fecha** sin tocar nada: abre cualquier página con `?season=navidad`.
Se mantiene mientras la pestaña siga abierta. `?season=off` la apaga y `?season=auto` vuelve a las fechas.

## Cómo crear una temporada nueva (ej. Halloween)

1. Copia `src/seasons/navidad/` como `src/seasons/halloween/` y quita lo que no uses (todas las piezas son opcionales).
2. En `halloween/index.ts` cambia `id`, `name`, `from`/`until` (ej. `"10-15"` → `"11-02"`), el logo y el descuento (o quita `promo`).
3. Cambia las clases CSS a un prefijo propio (ej. `hw-`) para no chocar con las de otras temporadas.
4. Registra la temporada en `registry.ts` (`THEMES = [navidad, halloween]`) y su CSS en `seasons.css`.
5. Pon el logo en `public/seasons/halloween/` (webp, ~720 px de ancho) y el original en `design/seasons/halloween/`.
6. Pruébala en `http://localhost:3000/?season=halloween`.

## Cosas a tener en cuenta

- **El código del descuento no se valida solo.** Si el cliente lo copia, se añade como línea al pedido de WhatsApp
  (`claimedPromoCode()` en `app/carrito/page.tsx`) y el descuento se aplica a mano.
- El panel `/admin` nunca lleva decoración.
- Con "reducir movimiento" activado en el sistema, la nieve no aparece y las animaciones se detienen.
- En el primer pintado el servidor usa la fecha en la que arrancó o compiló; el navegador la corrige con la fecha real.
  Si el sitio queda desplegado y cruza el inicio o el fin de una temporada, el logo puede parpadear un instante hasta
  que se hidrata. Para evitarlo, vuelve a desplegar al empezar y al terminar cada temporada.
- Todas las temporadas viajan en el mismo paquete de JavaScript (son pocas y pequeñas). Si crecen mucho, se pueden
  cargar con `next/dynamic` desde `registry.ts`.
