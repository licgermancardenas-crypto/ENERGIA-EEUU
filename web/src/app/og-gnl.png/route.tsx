// Vista previa al compartir /gnl: exportaciones de GNL del último año completo (EIA, poe2).
import { readFileSync } from "node:fs";
import path from "node:path";

import { imagenOG, n } from "@/lib/og";

export const dynamic = "force-static";

export function GET() {
  const f = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/gnl/flujos.json"), "utf-8"));
  const a: string = f.anios.at(-1);
  const por = new Map<string, number>();
  for (const x of f.flujos as { p: string; v: Record<string, number> }[]) if (x.v[a]) por.set(x.p, (por.get(x.p) ?? 0) + x.v[a]);
  const total = [...por.values()].reduce((s, v) => s + v, 0);
  const [top, vTop] = [...por].sort((p, q) => q[1] - p[1])[0];
  return imagenOG("El gas de EE. UU. al mundo", "Exportaciones de gas natural licuado por terminal y país", [
    { rotulo: `Exportado en ${a}`, valor: `${n(total / 1000)} Bcf`, detalle: "miles de millones de pies cúbicos" },
    { rotulo: "Destinos", valor: n(por.size), detalle: `países en ${a}` },
    { rotulo: `Principal: ${f.paises[top].nombre}`, valor: `${n(vTop / 1000)} Bcf`, detalle: `en ${a}` },
  ]);
}
