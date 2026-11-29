// Vista previa al compartir /distribucion: terminales de distribución de la EIA (EIA-815).
import { readFileSync } from "node:fs";
import path from "node:path";

import { siglaDe, ESTADOS } from "@/lib/estados-us";
import { imagenOG, n } from "@/lib/og";

export const dynamic = "force-static";

export function GET() {
  const t = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/petroleo/terminales.json"), "utf-8"));
  const p = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/petroleo/meta.json"), "utf-8"));
  const por = new Map<string, number>();
  for (const f of t.features as { properties: { estado: string } }[]) { const s = siglaDe(f.properties.estado) ?? f.properties.estado; por.set(s, (por.get(s) ?? 0) + 1); }
  const [top, nt] = [...por].sort((a, b) => b[1] - a[1])[0];
  return imagenOG("Cómo llega a tu ciudad", "Terminales de distribución de combustibles en EE. UU.", [
    { rotulo: "Terminales de distribución", valor: n(t.features.length), detalle: "en el país (EIA-815)" },
    { rotulo: `Estado con más: ${ESTADOS[top]?.es ?? top}`, valor: n(nt), detalle: "terminales" },
    { rotulo: "Poliductos de productos", valor: `${n(p.capas.poliductos.km_total)} km`, detalle: "en la capa de la EIA" },
  ]);
}
