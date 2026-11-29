// Vista previa al compartir /shale: los mismos datos del timelapse (EIA, crpdn mensual).
import { readFileSync } from "node:fs";
import path from "node:path";

import { imagenOG, mesCorto, n } from "@/lib/og";

export const dynamic = "force-static";

export function GET() {
  const s = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/petroleo/shale.json"), "utf-8"));
  const u = s.meses.length - 1, m = mesCorto(s.meses[u]), ini = mesCorto(s.meses[0]);
  return imagenOG("La revolución del shale", "Producción de crudo por estado, mes a mes desde 2005", [
    { rotulo: "Total de EE. UU.", valor: n(s.nacional[u]), detalle: `mil b/d · ${m} (${n(s.nacional[0])} en ${ini})` },
    { rotulo: "Texas", valor: n(s.estados.TX[u]), detalle: `mil b/d · ${m} (${n(s.estados.TX[0])} en ${ini})` },
    { rotulo: "Nuevo México", valor: n(s.estados.NM[u]), detalle: `mil b/d · ${m} (${n(s.estados.NM[0])} en ${ini})` },
  ]);
}
