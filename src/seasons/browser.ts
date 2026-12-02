"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** Falso en el servidor y durante la hidratación; verdadero ya en el navegador. */
export function useMounted(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(prefers-reduced-motion: reduce)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** localStorage que no falla en navegación privada o con el almacenamiento bloqueado. */
export const store = {
  get: (k: string): string | null => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};
