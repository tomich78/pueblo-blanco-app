import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { generarExcelCajas, type FilaCaja } from "@/lib/cajas-excel";

type Libro = Omit<FilaCaja, "caja" | "cantidad">;
type Ubicacion = { caja: string; cantidad: number; books: Libro | null };

// Sin parámetros exporta todas las cajas; con ?caja=2&caja=Dpto, solo esas.
export async function GET(request: NextRequest) {
  const elegidas = request.nextUrl.searchParams.getAll("caja");
  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", userData.user.id)
    .single();
  if (!profile?.is_admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const { data: cajas, error: cajasError } = await supabase
    .from("cajas")
    .select("nombre");
  if (cajasError) return errorDeLectura(cajasError);

  let ubicaciones: Ubicacion[];
  try {
    ubicaciones = await fetchAll<Ubicacion>((desde, hasta) =>
      supabase
        .from("ubicaciones")
        .select("caja, cantidad, books(title, author, publisher, isbn, price)")
        .order("id")
        .range(desde, hasta)
    );
  } catch (error) {
    return errorDeLectura(error as Error);
  }

  const filas: FilaCaja[] = ubicaciones.map((u) => ({
    caja: u.caja,
    title: u.books?.title ?? "Libro",
    author: u.books?.author ?? "",
    publisher: u.books?.publisher ?? null,
    isbn: u.books?.isbn ?? null,
    price: u.books?.price ?? 0,
    cantidad: u.cantidad,
  }));

  const excel = await generarExcelCajas(
    cajas.map((c) => c.nombre),
    filas,
    elegidas
  );
  if (!excel) {
    return NextResponse.json({ error: "Caja no encontrada" }, { status: 404 });
  }

  const fecha = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
  });

  return new Response(excel as ArrayBuffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nombreDeArchivo(elegidas)}-${fecha}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}

function nombreDeArchivo(elegidas: string[]) {
  if (elegidas.length === 0) return "libros-por-caja";
  if (elegidas.length > 1) return "libros-cajas-elegidas";
  const caja = elegidas[0]
    .normalize("NFD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return `libros-caja-${caja}`;
}

function errorDeLectura(error: { message: string }) {
  console.error("Error exportando cajas:", error.message);
  return NextResponse.json(
    { error: "No se pudieron leer las cajas" },
    { status: 500 }
  );
}
