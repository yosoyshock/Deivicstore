import { inRange, monthDay } from "./dates";
import { THEMES, getTheme } from "./registry";
import type { SeasonTheme } from "./types";

/** Valor de NEXT_PUBLIC_SEASON: "auto" (por fechas, por defecto), "off" (ninguna) o el id de una temporada (forzarla). */
export const ENV_OVERRIDE = process.env.NEXT_PUBLIC_SEASON ?? "auto";

/**
 * Qué temporada está activa. `override`: "off" apaga todo, un id la fuerza, "auto" o vacío decide por la fecha.
 */
export function resolveSeason(now: Date, override: string = ENV_OVERRIDE): SeasonTheme | null {
  if (override === "off") return null;
  const forced = getTheme(override);
  if (forced) return forced;
  const md = monthDay(now);
  return THEMES.find((t) => inRange(md, t.from, t.until)) ?? null;
}
