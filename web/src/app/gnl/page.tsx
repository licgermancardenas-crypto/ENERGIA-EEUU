import { readFileSync } from "node:fs";
import path from "node:path";

import { GloboGNL } from "@/components/gnl";
import { Encabezado } from "@/components/marco";
import { cargarDatos } from "@/lib/datos";
import { indicadores } from "@/lib/indicadores";

export const metadata = {
  title: "El gas de EE. UU. al mundo · Pulso Energético de EE. UU.",
  openGraph: { images: [{ url: "/og-gnl.png", width: 1200, height: 630, alt: "El gas de EE. UU. al mundo, con datos de la EIA" }] },
  twitter: { card: "summary_large_image", images: ["/og-gnl.png"] },
};

export default function PaginaGNL() {
  const i = indicadores(cargarDatos());
  const f = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/gnl/flujos.json"), "utf-8")) as { fuente: string; fecha_descarga: string };
  const [a, m, dd] = f.fecha_descarga.split("-");
  return (
    <div className="flex min-h-screen flex-col bg-[#05080f]">
      <Encabezado activa="GNL" titulo="El gas de EE. UU. al mundo"
        bajada="Exportaciones anuales de gas natural licuado por terminal y país de destino, 2016 a 2025" ind={i} />
      <main className="mx-auto w-full max-w-[1400px] px-4 py-5">
        <GloboGNL />
        <section className="mt-4 grid gap-1 text-xs text-[#b9a999]">
          <p>Fuente: {f.fuente}. Datos descargados el {dd}/{m}/{a}. La suma de los arcos de cada año coincide con el total de exportaciones de GNL de EE. UU. que publica la EIA (diferencia de redondeo).</p>
          <p>Terminales: capa de GNL de la EIA que usa el sitio; Plaquemines (LA) no está en esa capa y se ubica en su parroquia, de forma aproximada.
            Países: Natural Earth 1:110m (dominio público); Baréin, Singapur, Barbados, Antigua y Barbuda y Malta se ubican en su capital.
            &quot;Otros puntos&quot; agrupa salidas terrestres por camión o contenedor. Entre 2019 y 2022 la EIA publica para algunos países
            (por ejemplo México y Portugal) un total mayor que la suma de sus filas por terminal: esa diferencia figura como &quot;Terminal no informada por la EIA&quot;.</p>
        </section>
      </main>
      <footer className="mx-auto w-full max-w-[1400px] px-4 pb-5 text-xs text-[#b9a999]">
        Fuente: EIA (API v2) · Natural Earth · Autor: Germán Cárdenas
        {" · "}<a className="underline underline-offset-2 hover:text-white" href="https://github.com/licgermancardenas-crypto/ENERGIA-EEUU">Código</a>
      </footer>
    </div>
  );
}
