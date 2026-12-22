import ExcelJS from "exceljs";

export type FilaCaja = {
  caja: string;
  title: string;
  author: string;
  publisher: string | null;
  isbn: string | null;
  price: number;
  cantidad: number;
};

const COLUMNAS = [
  { header: "Caja", key: "caja", width: 16 },
  { header: "Título", key: "title", width: 50 },
  { header: "Autor", key: "author", width: 32 },
  { header: "Editorial", key: "publisher", width: 24 },
  { header: "ISBN", key: "isbn", width: 18 },
  { header: "Precio", key: "price", width: 12 },
  { header: "Cantidad", key: "cantidad", width: 10 },
];

const comparar = (a: string, b: string) =>
  a.localeCompare(b, "es", { numeric: true });

// Excel no admite estos caracteres, ni más de 31, ni nombres de hoja repetidos.
function nombreDeHoja(caja: string, usados: Set<string>) {
  const base = `Caja ${caja}`.replace(/[\\/?*[\]:]/g, "-").replace(/'+$/, "");
  let nombre = base.slice(0, 31);
  for (let n = 2; usados.has(nombre.toLowerCase()); n++) {
    const sufijo = ` (${n})`;
    nombre = base.slice(0, 31 - sufijo.length) + sufijo;
  }
  usados.add(nombre.toLowerCase());
  return nombre;
}

function agregarHoja(wb: ExcelJS.Workbook, nombre: string, filas: FilaCaja[]) {
  const hoja = wb.addWorksheet(nombre, {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  hoja.columns = COLUMNAS;
  hoja.getRow(1).font = { bold: true };
  hoja.getColumn("price").numFmt = '"$"#,##0.00';
  hoja.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: COLUMNAS.length },
  };
  hoja.addRows(filas);
}

/**
 * Una hoja por caja (incluidas las vacías) y, si hay más de una, una primera
 * hoja con todos los libros juntos. Sin `elegidas` exporta todas las cajas.
 * Devuelve null si ninguna de las elegidas existe.
 */
export async function generarExcelCajas(
  cajas: string[],
  filas: FilaCaja[],
  elegidas: string[] = []
) {
  const nombres = [...new Set([...cajas, ...filas.map((f) => f.caja)])]
    .filter((c) => elegidas.length === 0 || elegidas.includes(c))
    .sort(comparar);
  if (elegidas.length > 0 && nombres.length === 0) return null;

  const ordenadas = filas
    .filter((f) => nombres.includes(f.caja))
    .sort((a, b) => comparar(a.caja, b.caja) || comparar(a.title, b.title));

  const wb = new ExcelJS.Workbook();
  const usados = new Set<string>();

  if (nombres.length !== 1) {
    const resumen = elegidas.length > 0 ? "Cajas elegidas" : "Todas las cajas";
    usados.add(resumen.toLowerCase());
    agregarHoja(wb, resumen, ordenadas);
  }
  for (const caja of nombres) {
    agregarHoja(
      wb,
      nombreDeHoja(caja, usados),
      ordenadas.filter((f) => f.caja === caja)
    );
  }

  return wb.xlsx.writeBuffer();
}
