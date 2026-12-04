/** Supabase corta cada consulta en 1.000 filas: esto lee por páginas hasta traer todo. `q(desde, hasta)` debe terminar en .range(desde, hasta). */
export async function fetchAll<T>(q: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>, page = 500) {
  const rows: T[] = [];
  for (let from = 0; ; from += page) {
    const { data, error } = await q(from, from + page - 1);
    if (error) return { data: null as T[] | null, error };
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < page) break;
  }
  return { data: rows as T[] | null, error: null };
}
