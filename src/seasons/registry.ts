import type { SeasonTheme } from "./types";
import { navidad } from "./navidad";

/**
 * Temporadas registradas. Para añadir una (Halloween, Día de la Madre...) crea su carpeta y agrégala aquí.
 * Si dos coinciden en fechas gana la primera de la lista. Ver src/seasons/README.md
 */
export const THEMES: SeasonTheme[] = [navidad];

export const getTheme = (id: string | null | undefined): SeasonTheme | null => THEMES.find((t) => t.id === id) ?? null;
