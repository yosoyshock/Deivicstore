"use client";
import { getActiveSeasonId } from "./hooks";
import { getTheme } from "./registry";
import { store } from "./browser";

const CLAIM_KEY = "season-claim";

/** El cliente copió el código de la temporada `id`. */
export function claimPromo(id: string, code: string) {
  store.set(CLAIM_KEY, JSON.stringify({ id, code }));
}

/** Código de descuento que el cliente copió y que sigue vigente (su temporada sigue activa). "" si no hay. */
export function claimedPromoCode(): string {
  try {
    const c = JSON.parse(store.get(CLAIM_KEY) ?? "null") as { id: string; code: string } | null;
    if (!c || c.id !== getActiveSeasonId()) return "";
    return getTheme(c.id)?.promo?.code === c.code ? c.code : "";
  } catch {
    return "";
  }
}
