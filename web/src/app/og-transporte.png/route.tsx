// Vista previa al compartir /transporte: crudo entre regiones por medio (EIA, petroleum/move).
import { readFileSync } from "node:fs";
import path from "node:path";

import { imagenOG, n } from "@/lib/og";

export const dynamic = "force-static";

export function GET() {
  const t = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/transporte.json"), "utf-8"));
  const meses: string[] = t.meses;
  const anios = [...new Set(meses.map((m) => m.slice(0, 4)))].filter((a) => meses.filter((m) => m.startsWith(a)).length === 12);
  const dias = (a: string) => (Number(a) % 4 === 0 ? 366 : 365);
  const porModo = (a: string, modo: string) => (t.rutas as { modo: string; v: (number | null)[] }[]).filter((r) => r.modo === modo)
    .reduce((s, r) => s + r.v.reduce<number>((x, v, j) => x + (meses[j].startsWith(a) ? v ?? 0 : 0), 0), 0) / dias(a);
  const ult = anios.at(-1)!;
  const total = (a: string) => porModo(a, "ducto") + porModo(a, "barco") + porModo(a, "tren");
  const pico = anios.reduce((p, a) => (porModo(a, "tren") / total(a) > porModo(p, "tren") / total(p) ? a : p));
  return imagenOG("Cómo viaja el petróleo", "Crudo entre las regiones de EE. UU. por ducto, barco y tren", [
    { rotulo: `Movido en ${ult}`, valor: n(total(ult)), detalle: "miles de barriles por día" },
    { rotulo: "Por ducto", valor: `${n((porModo(ult, "ducto") / total(ult)) * 100)} %`, detalle: `del total en ${ult}` },
    { rotulo: "Por tren", valor: `${n((porModo(pico, "tren") / total(pico)) * 100)} %`, detalle: `en ${pico} (${n((porModo(ult, "tren") / total(ult)) * 100)} % en ${ult})` },
  ]);
}
