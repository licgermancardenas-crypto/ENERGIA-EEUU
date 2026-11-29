import { readFileSync } from "node:fs";
import path from "node:path";

import { geoAlbersUsa, geoPath, type GeoPermissibleObjects } from "d3-geo";

import { Encabezado } from "@/components/marco";
import { type DatosShale, ShaleTimelapse } from "@/components/shale";
import { cargarDatos, cargarGeo } from "@/lib/datos";
import { indicadores } from "@/lib/indicadores";

export const metadata = {
  title: "La revolución del shale · Pulso Energético de EE. UU.",
  openGraph: { images: [{ url: "/og-shale.png", width: 1200, height: 630, alt: "La revolución del shale, con datos de la EIA" }] },
  twitter: { card: "summary_large_image", images: ["/og-shale.png"] },
};

const W = 960, H = 560;
// Golfo de México federal (offshore): punto de referencia en el mar, frente a Luisiana (no es un dato)
const GOLFO: [number, number] = [-90.3, 27.6];
// nombres en castellano de los estados productores que en inglés cambian (el resto se escribe igual)
const ES: Record<string, string> = {
  NM: "Nuevo México", ND: "Dakota del Norte", SD: "Dakota del Sur", LA: "Luisiana", PA: "Pensilvania",
  NY: "Nueva York", WV: "Virginia Occidental", MS: "Misisipi", MO: "Misuri", MI: "Míchigan", KS: "Kansas",
};

interface Shale {
  fuente: string; unidad: string; fecha_descarga: string; nota: string;
  meses: string[]; nacional: (number | null)[]; offshore_golfo: (number | null)[]; estados: Record<string, (number | null)[]>;
}

export default function PaginaShale() {
  const d = cargarDatos();
  const g = cargarGeo();
  const i = indicadores(d);
  const pub = (rel: string) => JSON.parse(readFileSync(path.join(process.cwd(), "public", rel), "utf-8"));
  const s = pub("data/petroleo/shale.json") as Shale;
  const estadosGeo = pub("data/geo/mapa_estados.geojson") as { features: { geometry: GeoPermissibleObjects }[] };
  // proyección en el servidor: el cliente recibe el contorno ya dibujado y las posiciones en píxeles
  const proy = geoAlbersUsa().fitExtent([[8, 8], [W - 8, H - 8]], estadosGeo as unknown as GeoPermissibleObjects);
  const camino = geoPath(proy).digits(1);
  const contorno = estadosGeo.features.map((f) => camino(f.geometry) ?? "").join("");
  const xy = (c: [number, number] | null | undefined) => {
    const p = c ? proy(c) : null;
    return p ? ([Math.round(p[0]), Math.round(p[1])] as [number, number]) : null;
  };
  const porSigla = new Map(g.estados.map((e) => [e.k, e]));
  const datos: DatosShale = {
    meses: s.meses, nacional: s.nacional, contorno, ancho: W, alto: H,
    fuente: s.fuente, fechaDescarga: s.fecha_descarga,
    series: [
      ...Object.entries(s.estados).map(([k, valores]) => ({ k, nombre: ES[k] ?? porSigla.get(k)?.nombre ?? k, valores, xy: xy(porSigla.get(k)?.centro) })),
      { k: "GOM", nombre: "Golfo (offshore)", valores: s.offshore_golfo, xy: xy(GOLFO) },
    ],
  };
  const [a, m, dd] = s.fecha_descarga.split("-");
  return (
    <div className="flex min-h-screen flex-col bg-[#05080f]">
      <Encabezado activa="Shale" titulo="La revolución del shale"
        bajada="Producción mensual de crudo por estado desde 2005: cómo cambió el mapa petrolero de EE. UU." ind={i} />
      <main className="mx-auto w-full max-w-[1400px] px-4 py-5">
        <ShaleTimelapse datos={datos} />
        <section className="mt-4 grid gap-1 text-xs text-[#b9a999]">
          <p>Fuente: {s.fuente}. Unidad: {s.unidad}. Datos descargados el {dd}/{m}/{a}.</p>
          <p>{s.nota} La suma de los estados y el Golfo da entre 0,2 % y 1,4 % menos que el total del país: la EIA publica el total con zonas que no asigna a ningún estado.</p>
          <p>Los meses sin dato de un estado quedan vacíos (no se estiman). La posición del círculo del Golfo es solo de referencia.</p>
        </section>
      </main>
      <footer className="mx-auto w-full max-w-[1400px] px-4 pb-5 text-xs text-[#b9a999]">
        Fuente: EIA (API v2) · U.S. Census (contornos de los estados) · Autor: Germán Cárdenas
        {" · "}<a className="underline underline-offset-2 hover:text-white" href="https://github.com/licgermancardenas-crypto/ENERGIA-EEUU">Código</a>
      </footer>
    </div>
  );
}
