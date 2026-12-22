"use client";

import { useState } from "react";

const RUTA = "/api/admin/cajas/export";

const BOTON =
  "rounded-full bg-accent text-white px-5 py-2.5 text-sm font-medium hover:bg-accent-hover";

export function ExportarCajas({ cajas }: { cajas: string[] }) {
  const [abierto, setAbierto] = useState(false);
  const [elegidas, setElegidas] = useState<string[]>([]);

  function alternar(caja: string) {
    setElegidas((prev) =>
      prev.includes(caja) ? prev.filter((c) => c !== caja) : [...prev, caja]
    );
  }

  const parametros = new URLSearchParams(elegidas.map((c) => ["caja", c]));

  return (
    <div className="mb-6">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        className="text-sm font-medium text-accent hover:underline"
      >
        Exportar a Excel {abierto ? "▲" : "▼"}
      </button>

      {abierto && (
        <div className="border border-border bg-surface rounded-xl p-4 mt-3">
          <fieldset>
            <legend className="text-sm text-muted mb-3">
              Elegí una o más cajas, o exportá todas.
            </legend>
            <div className="flex flex-wrap gap-2">
              {cajas.map((caja) => (
                <label
                  key={caja}
                  className="flex items-center gap-2 border border-border rounded-lg px-3 py-2 text-sm cursor-pointer hover:border-accent"
                >
                  <input
                    type="checkbox"
                    checked={elegidas.includes(caja)}
                    onChange={() => alternar(caja)}
                    className="w-4 h-4 accent-accent"
                  />
                  {caja}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center gap-4 mt-4">
            {elegidas.length > 0 && (
              <>
                <a href={`${RUTA}?${parametros}`} download className={BOTON}>
                  Exportar {elegidas.length}{" "}
                  {elegidas.length === 1 ? "caja" : "cajas"}
                </a>
                <button
                  type="button"
                  onClick={() => setElegidas([])}
                  className="text-sm text-muted hover:text-accent"
                >
                  Limpiar
                </button>
              </>
            )}
            <a
              href={RUTA}
              download
              className={
                elegidas.length > 0
                  ? "text-sm text-accent hover:underline"
                  : BOTON
              }
            >
              Exportar todas
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
