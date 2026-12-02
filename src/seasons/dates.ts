/** Fecha "MM-DD" de hoy en Bogotá. */
export function monthDay(now: Date): string {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? "00";
  return `${get("month")}-${get("day")}`;
}

/** ¿`md` está dentro de [from, until]? Soporta rangos que cruzan el año (11-15 → 01-06). */
export function inRange(md: string, from: string, until: string): boolean {
  return from <= until ? md >= from && md <= until : md >= from || md <= until;
}

/** "01-06" → "6 de enero" */
export function formatMonthDay(md: string): string {
  const [m, d] = md.split("-").map(Number);
  return new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2000, m - 1, d, 12)));
}
