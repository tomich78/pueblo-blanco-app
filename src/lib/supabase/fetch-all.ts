// Supabase devuelve como máximo 1000 filas por consulta.
const PAGINA = 1000;

type Respuesta = {
  data: unknown[] | null;
  error: { message: string } | null;
};

/**
 * Lee todas las filas de una consulta, de a páginas.
 * La consulta tiene que ordenar por una columna única (o usarla de desempate)
 * para que no se repitan ni se salteen filas entre páginas.
 */
export async function fetchAll<T>(
  consulta: (desde: number, hasta: number) => PromiseLike<Respuesta>
): Promise<T[]> {
  const filas: T[] = [];
  for (let desde = 0; ; desde += PAGINA) {
    const { data, error } = await consulta(desde, desde + PAGINA - 1);
    if (error) throw new Error(error.message);
    const pagina = (data ?? []) as T[];
    filas.push(...pagina);
    if (pagina.length < PAGINA) return filas;
  }
}
