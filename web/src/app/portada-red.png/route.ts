// Mini mapa de gasoductos del hero como PNG generado UNA vez en la build.
// Antes: capa de 1,26 MB proyectada con d3 en el navegador; después, SVG de 460 KB que el navegador
// igual tardaba en pintar. Un PNG de 16 colores (~40 KB) se decodifica fuera del hilo principal.
import sharp from "sharp";

import { svgRedPortada } from "@/lib/portada-red";

export const dynamic = "force-static";

export async function GET() {
  const png = await sharp(Buffer.from(svgRedPortada()), { density: 72 }).resize(760)
    .png({ palette: true, colors: 16, compressionLevel: 9 }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
}
