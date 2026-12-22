import type { SupabaseClient } from "@supabase/supabase-js";

/** Nombres de las cajas deshabilitadas (sus libros no salen en el catálogo). */
export async function cajasDeshabilitadas(
  supabase: SupabaseClient
): Promise<Set<string>> {
  const { data, error } = await supabase
    .from("cajas")
    .select("nombre")
    .eq("activa", false);
  if (error) {
    // Si todavía no se corrió v7_cajas_deshabilitadas.sql, están todas habilitadas.
    console.error("Error leyendo cajas deshabilitadas:", error.message);
    return new Set();
  }
  return new Set(data.map((c) => c.nombre as string));
}

/** Primero las habilitadas; dentro de cada grupo, la que más ejemplares tiene. */
export function ordenarParaVender<T extends { caja: string; cantidad: number }>(
  cajas: T[],
  deshabilitadas: Set<string>
): T[] {
  return [...cajas].sort(
    (a, b) =>
      Number(deshabilitadas.has(a.caja)) - Number(deshabilitadas.has(b.caja)) ||
      b.cantidad - a.cantidad
  );
}
