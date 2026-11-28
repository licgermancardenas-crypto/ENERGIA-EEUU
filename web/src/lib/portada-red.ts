// Mini mapa de la red de gasoductos del hero (solo servidor, se usa en la build).
import { readFileSync } from "node:fs";
import path from "node:path";

import { geoAlbersUsa, geoPath, type GeoPermissibleObjects } from "d3-geo";

import { cargarGeo } from "@/lib/datos";

const W = 960, H = 560;
type Coleccion = { type: "FeatureCollection"; features: { geometry: GeoPermissibleObjects }[] };
const leer = (n: string) =>
  JSON.parse(readFileSync(path.join(process.cwd(), "public/data/geo", `mapa_${n}.geojson`), "utf-8")) as Coleccion;

/** SVG del mini mapa: estados + red de la EIA + Henry Hub (proyección Albers USA, 960×560). */
export function svgRedPortada(): string {
  const estados = leer("estados"), red = leer("red");
  const p = geoAlbersUsa().fitExtent([[8, 8], [W - 8, H - 8]], estados as unknown as GeoPermissibleObjects);
  // se ve a ~380 px de ancho: coordenadas enteras sobre 960 px alcanzan; se quitan puntos repetidos
  const d = geoPath(p).digits(0);
  const limpiar = (s: string) => {
    let previo = "";
    return s.split(/(?=[MLZ])/).filter((tk) => {
      if (tk[0] !== "L") { previo = tk.slice(1); return true; }
      const igual = tk.slice(1) === previo;
      previo = tk.slice(1);
      return !igual;
    }).join("");
  };
  const unir = (c: Coleccion) => c.features.map((f) => limpiar(d(f.geometry) ?? "")).join("");
  const hh = cargarGeo().puntos.hubs.find((h) => h.nombre === "Henry Hub");
  const xy = hh ? p([hh.lon, hh.lat]) : null;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">` +
    `<path d="${unir(estados)}" fill="#0b1f3a" fill-opacity="0.35" stroke="#23446f" stroke-width="0.8"/>` +
    `<path d="${unir(red)}" fill="none" stroke="#5fb3e6" stroke-opacity="0.7" stroke-width="0.7"/>` +
    (xy ? `<circle cx="${xy[0].toFixed(1)}" cy="${xy[1].toFixed(1)}" r="9" fill="#c4531a" stroke="#fff" stroke-width="2"/>` : "") +
    `</svg>`;
  return svg;
}
