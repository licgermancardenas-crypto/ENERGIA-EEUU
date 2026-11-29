// Vista previa al compartir /bateria: gas almacenado de la última semana (EIA, stor/wkly).
import { readFileSync } from "node:fs";
import path from "node:path";

import { dia, imagenOG, n } from "@/lib/og";

export const dynamic = "force-static";

export function GET() {
  const b = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/bateria.json"), "utf-8"));
  const u = b.semanas.length - 1, tot: number[] = b.regiones.R48.valores;
  const mayor = ["R31", "R32", "R33", "R34", "R35"].map((k) => b.regiones[k]).sort((p, q) => q.valores[u] - p.valores[u])[0];
  return imagenOG("La batería del país", "Gas natural almacenado bajo tierra, semana a semana desde 2015", [
    { rotulo: "Lower 48 (total)", valor: `${n(tot[u])} Bcf`, detalle: `semana al ${dia(b.semanas[u])}` },
    { rotulo: "Nivel", valor: `${n((tot[u] / Math.max(...tot)) * 100)} %`, detalle: "del máximo semanal desde 2015" },
    { rotulo: `Región mayor: ${mayor.nombre}`, valor: `${n(mayor.valores[u])} Bcf`, detalle: `semana al ${dia(b.semanas[u])}` },
  ]);
}
