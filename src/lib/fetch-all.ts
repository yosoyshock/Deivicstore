/** Supabase corta cada consulta en 1.000 filas: esto lee por páginas hasta traer todo. `q(desde, hasta)` debe terminar en .range(desde, hasta).
 *  Las páginas se piden en tandas en paralelo (antes una por una: el inventario tardaba ~12 s). */
export async function fetchAll<T>(q: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>, page = 500, wave = 6) {
  const rows: T[] = [];
  for (let start = 0; ; start += page * wave) {
    const res = await Promise.all(Array.from({ length: wave }, (_, i) => q(start + i * page, start + (i + 1) * page - 1)));
    for (const { data, error } of res) {
      if (error) return { data: null as T[] | null, error };
      rows.push(...((data ?? []) as T[]));
    }
    const last = res[wave - 1].data;
    if (!last || last.length < page) break;
  }
  return { data: rows as T[] | null, error: null };
}
