import { readFileSync } from "node:fs";
import path from "node:path";

import { geoAlbersUsa, geoPath, type GeoPermissibleObjects } from "d3-geo";

import { type DatosDistribucion, DistribucionCiudad } from "@/components/distribucion";
import { Encabezado } from "@/components/marco";
import { cargarDatos } from "@/lib/datos";
import { ESTADOS, REGIONES_PADD, siglaDe } from "@/lib/estados-us";
import { indicadores } from "@/lib/indicadores";

export const metadata = {
  title: "Cómo llega a tu ciudad · Pulso Energético de EE. UU.",
  openGraph: { images: [{ url: "/og-distribucion.png", width: 1200, height: 630, alt: "Terminales de distribución de combustibles en EE. UU., con datos de la EIA" }] },
  twitter: { card: "summary_large_image", images: ["/og-distribucion.png"] },
};

const W = 960, H = 560;
const fmt = (v: number) => new Intl.NumberFormat("es-AR").format(v);

export default function PaginaDistribucion() {
  const i = indicadores(cargarDatos());
  const pub = (rel: string) => JSON.parse(readFileSync(path.join(process.cwd(), "public", rel), "utf-8"));
  const term = pub("data/petroleo/terminales.json") as { features: { geometry: { coordinates: [number, number] }; properties: { estado: string; padd: number } }[] };
  const poli = pub("data/petroleo/poliductos.json") as { type: string; features: { geometry: GeoPermissibleObjects }[] };
  const meta = pub("data/petroleo/meta.json") as { capas: Record<string, { origen?: string; vintage?: string; km_total?: number }> };
  const ciudades = pub("data/ciudades.json") as { filas: unknown[]; fuente: string };
  const estadosGeo = pub("data/geo/mapa_estados.geojson") as { features: { geometry: GeoPermissibleObjects }[] };

  const proy = geoAlbersUsa().fitExtent([[8, 8], [W - 8, H - 8]], estadosGeo as unknown as GeoPermissibleObjects);
  const camino = geoPath(proy).digits(1);
  const datos: DatosDistribucion = {
    ancho: W, alto: H, escala: proy.scale(), traslado: proy.translate() as [number, number],
    contorno: estadosGeo.features.map((f) => camino(f.geometry) ?? "").join(""),
    poliductos: poli.features.map((f) => camino(f.geometry) ?? "").join(""),
    terminales: term.features.map((f) => proy(f.geometry.coordinates)).filter((p): p is [number, number] => !!p)
      .map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10] as [number, number]),
  };

  const total = term.features.length;
  const porPadd = new Map<number, number>();
  const porEstado = new Map<string, number>();
  for (const f of term.features) {
    porPadd.set(f.properties.padd, (porPadd.get(f.properties.padd) ?? 0) + 1);
    const s = siglaDe(f.properties.estado) ?? f.properties.estado;
    porEstado.set(s, (porEstado.get(s) ?? 0) + 1);
  }
  const territorios = (porPadd.get(6) ?? 0) + (porPadd.get(7) ?? 0);
  const ranking = [...porEstado].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const maxEstado = ranking[0][1];
  const capa = meta.capas.terminales ?? {};
  const [va, vm] = (capa.vintage ?? "").split("-");

  return (
    <div className="flex min-h-screen flex-col bg-[#05080f]">
      <Encabezado activa="Distribución" titulo="Cómo llega a tu ciudad"
        bajada="Terminales de distribución de combustibles, poliductos y refinerías: el último tramo antes de la estación de servicio" ind={i} />
      <main className="mx-auto grid w-full max-w-[1400px] gap-4 px-4 py-5 text-white">
        <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="rounded-xl bg-[#070b16] p-5 ring-1 ring-white/10">
            <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">TERMINALES DE DISTRIBUCIÓN EN EL PAÍS</p>
            <p className="cifra mt-1 text-6xl font-semibold">{fmt(total)}</p>
            <p className="mt-1 text-sm text-[#e9dccf]">{fmt(total - territorios)} en los estados y {fmt(territorios)} en territorios (Puerto Rico, Islas Vírgenes y Guam).</p>
            <p className="mt-3 text-sm text-[#e9dccf]">Son los depósitos donde llegan la nafta, el diésel y el jet desde refinerías y poliductos, y donde se cargan
              los camiones que van a las estaciones de servicio.</p>
            <ul className="mt-4 grid gap-1 text-sm">
              {[1, 2, 3, 4, 5, 6, 7].filter((p) => porPadd.get(p)).map((p) => (
                <li key={p} className="flex justify-between gap-2"><span className="text-[#cfd9e8]">{REGIONES_PADD[p]}</span><span className="cifra">{fmt(porPadd.get(p)!)}</span></li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-[#b9a999]">Fuente: {capa.origen ?? "EIA, Petroleum Product Terminals"}{va ? `, versión ${vm}/${va}` : ""}.</p>
          </div>
          <div className="rounded-xl bg-[#070b16] p-5 ring-1 ring-white/10">
            <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">ESTADOS CON MÁS TERMINALES</p>
            <ol className="mt-3 grid gap-1.5 text-sm">
              {ranking.map(([s, n]) => (
                <li key={s} className="grid grid-cols-[150px_1fr_40px] items-center gap-2">
                  <span className="truncate text-[#e9dccf]">{ESTADOS[s]?.es ?? s}</span>
                  <span className="h-2.5 rounded-sm bg-[#f08a4b]" style={{ width: `${(n / maxEstado) * 100}%` }} />
                  <span className="cifra text-right">{fmt(n)}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-[11px] text-[#b9a999]">
              Poliductos de productos en la capa de la EIA: {fmt(Math.round(capa.km_total ?? meta.capas.poliductos?.km_total ?? 0))} km.
            </p>
          </div>
        </section>
        <DistribucionCiudad datos={datos} />
        <section className="grid gap-1 text-xs text-[#b9a999]">
          <p>Localidades: {ciudades.fuente}, {fmt(ciudades.filas.length)} ciudades, pueblos y lugares designados por el censo.</p>
          <p>Distancias en línea recta. La terminal, el poliducto y la refinería que se muestran son los más cercanos en el mapa: no necesariamente los que
            abastecen a esa ciudad, que no es un dato público. Las entradas de productos por región salen de la página Cómo viaja el petróleo.</p>
        </section>
      </main>
      <footer className="mx-auto w-full max-w-[1400px] px-4 pb-5 text-xs text-[#b9a999]">
        Fuente: EIA (EIA-815, capas geoespaciales y API v2) · U.S. Census (Gazetteer 2024 y contornos) · Autor: Germán Cárdenas
        {" · "}<a className="underline underline-offset-2 hover:text-white" href="https://github.com/licgermancardenas-crypto/ENERGIA-EEUU">Código</a>
      </footer>
    </div>
  );
}
