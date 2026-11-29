import { readFileSync } from "node:fs";
import path from "node:path";

import { geoAlbersUsa, geoPath, type GeoPermissibleObjects } from "d3-geo";

import { Encabezado } from "@/components/marco";
import { type DatosTransporte, type Modo, TransporteCrudo } from "@/components/transporte";
import { cargarDatos, cargarGeo } from "@/lib/datos";
import { indicadores } from "@/lib/indicadores";

export const metadata = {
  title: "Cómo viaja el petróleo · Pulso Energético de EE. UU.",
  openGraph: { images: [{ url: "/og-transporte.png", width: 1200, height: 630, alt: "Cómo viaja el petróleo, con datos de la EIA" }] },
  twitter: { card: "summary_large_image", images: ["/og-transporte.png"] },
};

const W = 960, H = 560;
// Regiones petroleras de la EIA (PAD Districts) por estado
const PADD: Record<string, string[]> = {
  R10: ["CT", "DE", "DC", "FL", "GA", "ME", "MD", "MA", "NH", "NJ", "NY", "NC", "PA", "RI", "SC", "VT", "VA", "WV"],
  R20: ["IL", "IN", "IA", "KS", "KY", "MI", "MN", "MO", "NE", "ND", "OH", "OK", "SD", "TN", "WI"],
  R30: ["AL", "AR", "LA", "MS", "NM", "TX"],
  R40: ["CO", "ID", "MT", "UT", "WY"],
  R50: ["AK", "AZ", "CA", "HI", "NV", "OR", "WA"],
};
const TINTE: Record<string, string> = { R10: "#14233d", R20: "#1a2a1f", R30: "#2d1d14", R40: "#22192f", R50: "#132a2d" };
const MESES = ["ene.", "feb.", "mar.", "abr.", "may.", "jun.", "jul.", "ago.", "sep.", "oct.", "nov.", "dic."];

interface Transporte {
  fuente: string; control: string; fecha_descarga: string; regiones: Record<string, string>; meses: string[];
  rutas: { o: string; d: string; modo: Modo; v: (number | null)[] }[]; dif_max_control: number;
  productos: { fuente: string; nota: string; rutas: { o: string; d: string; modo: Modo; v: (number | null)[] }[] };
}

export default function PaginaTransporte() {
  const d = cargarDatos();
  const g = cargarGeo();
  const i = indicadores(d);
  const pub = (rel: string) => JSON.parse(readFileSync(path.join(process.cwd(), "public", rel), "utf-8"));
  const t = pub("data/transporte.json") as Transporte;
  const estadosGeo = pub("data/geo/mapa_estados.geojson") as { features: { properties: { estado_key: string }; geometry: GeoPermissibleObjects }[] };
  const proy = geoAlbersUsa().fitExtent([[8, 8], [W - 8, H - 8]], estadosGeo as unknown as GeoPermissibleObjects);
  const camino = geoPath(proy).digits(1);
  const regionDe = (k: string) => Object.entries(PADD).find(([, v]) => v.includes(k))?.[0];
  const contornos = Object.keys(PADD).map((r) => ({
    k: r, d: estadosGeo.features.filter((f) => regionDe(f.properties.estado_key) === r).map((f) => camino(f.geometry) ?? "").join(""),
  }));
  // nodo de cada región: promedio de los centros de sus estados de los 48 contiguos (sin Alaska ni Hawái)
  const regiones = Object.entries(t.regiones).map(([k, nombre]) => {
    const pts = g.estados.filter((e) => regionDe(e.k) === k && !["AK", "HI"].includes(e.k) && e.centro)
      .map((e) => proy(e.centro as [number, number])).filter((p): p is [number, number] => !!p);
    const xy: [number, number] = [Math.round(pts.reduce((s, p) => s + p[0], 0) / pts.length), Math.round(pts.reduce((s, p) => s + p[1], 0) / pts.length)];
    return { k, nombre, xy, color: TINTE[k] };
  });
  // promedio diario de cada año: miles de barriles del año / días de los meses publicados
  const anios = [...new Set(t.meses.map((m) => m.slice(0, 4)))];
  const dias = (m: string) => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0).getDate();
  const diasAnio = Object.fromEntries(anios.map((a) => [a, t.meses.filter((m) => m.startsWith(a)).reduce((s, m) => s + dias(m), 0)]));
  const ultimo = t.meses.at(-1)!;
  const parcial = ultimo.slice(5, 7) !== "12" ? ultimo.slice(0, 4) : null;
  const anualizar = (r: { o: string; d: string; modo: Modo; v: (number | null)[] }) => ({
    o: r.o, d: r.d, modo: r.modo,
    anual: Object.fromEntries(anios.map((a) => [a, t.meses.reduce((s, m, j) => s + (m.startsWith(a) ? r.v[j] ?? 0 : 0), 0) / diasAnio[a]])),
  });
  const datos: DatosTransporte = {
    anios, parcial, mesesParcial: parcial ? `ene. a ${MESES[Number(ultimo.slice(5, 7)) - 1]}` : "",
    regiones, contornos, ancho: W, alto: H,
    rutas: t.rutas.map(anualizar),
    rutasProd: t.productos.rutas.map(anualizar),
  };
  const [aa, mm, dd] = t.fecha_descarga.split("-");
  return (
    <div className="flex min-h-screen flex-col bg-[#05080f]">
      <Encabezado activa="Transporte" titulo="Cómo viaja el petróleo"
        bajada="Crudo y productos refinados movidos entre las cinco regiones de EE. UU. por ducto, barco y tren, desde 2010" ind={i} />
      <main className="mx-auto w-full max-w-[1400px] px-4 py-5">
        <TransporteCrudo datos={datos} />
        <section className="mt-4 grid gap-1 text-xs text-[#b9a999]">
          <p>Fuente: {t.fuente}. Datos descargados el {dd}/{mm}/{aa}. Se cuentan solo los movimientos entre las cinco regiones (PAD Districts);
            el crudo que se mueve dentro de una misma región no figura.</p>
          <p>Control: la suma de ducto, barco y tren coincide con el total combinado que publica la EIA ({t.control}); diferencia máxima entre años:
            {" "}{(t.dif_max_control * 100).toLocaleString("es-AR", { maximumFractionDigits: 2 })} %.</p>
          <p>Productos refinados: {t.productos.fuente}. {t.productos.nota}</p>
          <p>Regiones: Costa Este (PADD 1), Medio Oeste (2), Costa del Golfo (3), Montañas (4) y Costa Oeste (5, incluye Alaska y Hawái).
            El punto de cada región es de referencia.</p>
        </section>
      </main>
      <footer className="mx-auto w-full max-w-[1400px] px-4 pb-5 text-xs text-[#b9a999]">
        Fuente: EIA (API v2) · U.S. Census (contornos) · Autor: Germán Cárdenas
        {" · "}<a className="underline underline-offset-2 hover:text-white" href="https://github.com/licgermancardenas-crypto/ENERGIA-EEUU">Código</a>
      </footer>
    </div>
  );
}
