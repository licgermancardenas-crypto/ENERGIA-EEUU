import { readFileSync } from "node:fs";
import path from "node:path";

import { type DatosBateria, BateriaGas } from "@/components/bateria";
import { Encabezado } from "@/components/marco";
import { cargarDatos } from "@/lib/datos";
import { indicadores } from "@/lib/indicadores";

export const metadata = {
  title: "La batería del país · Pulso Energético de EE. UU.",
  openGraph: { images: [{ url: "/og-bateria.png", width: 1200, height: 630, alt: "La batería del país, con datos de la EIA" }] },
  twitter: { card: "summary_large_image", images: ["/og-bateria.png"] },
};

interface Bateria {
  fuente: string; unidad: string; fecha_descarga: string; semanas: string[];
  regiones: Record<string, { nombre: string; valores: number[] }>;
}

export default function PaginaBateria() {
  const d = cargarDatos();
  const i = indicadores(d);
  const b = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/bateria.json"), "utf-8")) as Bateria;
  const n = b.semanas.length;
  const total = b.regiones.R48.valores;
  // rango y promedio de los 5 años anteriores para cada una de las últimas 52 semanas: la misma
  // posición 52, 104, … 260 semanas atrás (un año de 52 semanas corre 1 o 2 días por año)
  const banda = Array.from({ length: 52 }, (_, k) => {
    const j = n - 52 + k;
    const prev = [1, 2, 3, 4, 5].map((a) => total[j - 52 * a]);
    return { semana: b.semanas[j], min: Math.min(...prev), max: Math.max(...prev), prom: prev.reduce((s, v) => s + v, 0) / prev.length };
  });
  const datos: DatosBateria = {
    semanas: b.semanas, banda, fuente: b.fuente, fechaDescarga: b.fecha_descarga,
    total: { valores: total, max: Math.max(...total) },
    regiones: ["R31", "R32", "R33", "R34", "R35"].map((k) => ({ k, nombre: b.regiones[k].nombre, valores: b.regiones[k].valores, max: Math.max(...b.regiones[k].valores) })),
  };
  const [a, m, dd] = b.fecha_descarga.split("-");
  return (
    <div className="flex min-h-screen flex-col bg-[#05080f]">
      <Encabezado activa="Batería" titulo="La batería del país"
        bajada="Gas natural almacenado bajo tierra, semana a semana desde 2015: se llena en verano y se vacía en invierno" ind={i} />
      <main className="mx-auto w-full max-w-[1200px] px-4 py-5">
        <BateriaGas datos={datos} />
        <p className="mt-4 text-xs text-[#9db7dd]">
          Fuente: {b.fuente}. Unidad: Bcf (miles de millones de pies cúbicos). Datos descargados el {dd}/{m}/{a}. Las cinco regiones
          suman el total Lower 48 en todas las semanas.
        </p>
      </main>
      <footer className="mx-auto w-full max-w-[1200px] px-4 pb-5 text-xs text-[#9db7dd]">
        Fuente: EIA (API v2) · Autor: Germán Cárdenas
        {" · "}<a className="underline underline-offset-2 hover:text-white" href="https://github.com/licgermancardenas-crypto/ENERGIA-EEUU">Código</a>
      </footer>
    </div>
  );
}
