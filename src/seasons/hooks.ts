"use client";
import { useSyncExternalStore } from "react";
import { ENV_OVERRIDE, resolveSeason } from "./resolve";
import { getTheme } from "./registry";
import type { SeasonTheme } from "./types";

const OVERRIDE_KEY = "season-override";
const noop = () => () => {};

/**
 * Vista previa fuera de temporada: abre cualquier página con ?season=navidad (o el id que sea) y se mantiene
 * mientras la pestaña esté abierta. ?season=off la apaga y ?season=auto vuelve a las fechas.
 */
function readOverride(): string {
  try {
    const q = new URLSearchParams(window.location.search).get("season");
    if (q) {
      if (q === "auto") sessionStorage.removeItem(OVERRIDE_KEY);
      else sessionStorage.setItem(OVERRIDE_KEY, q);
    }
    return sessionStorage.getItem(OVERRIDE_KEY) ?? ENV_OVERRIDE;
  } catch {
    return ENV_OVERRIDE;
  }
}

/** Se calcula al arrancar el servidor o al compilar; solo sirve para que el primer pintado ya lleve la temporada. */
const SSR_ID = resolveSeason(new Date())?.id ?? "";

/** Id de la temporada activa en este navegador ("" si ninguna). */
export function getActiveSeasonId(): string {
  return resolveSeason(new Date(), readOverride())?.id ?? "";
}

/**
 * La temporada activa. En el servidor usa la fecha de arranque (sin parpadeo del logo); en el navegador
 * comprueba la fecha real y corrige si hace falta.
 */
export function useActiveSeason(): SeasonTheme | null {
  const id = useSyncExternalStore(noop, getActiveSeasonId, () => SSR_ID);
  return getTheme(id);
}
