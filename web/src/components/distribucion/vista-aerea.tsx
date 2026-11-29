"use client";

// Vista aérea real de una terminal: mosaicos de la foto aérea del USGS (The National Map, ortofotos
// USDA NAIP; dominio público, sin clave) centrados en la coordenada que publica la EIA para la terminal.
// Sin librerías: se calculan los mosaicos Web Mercator que cubren el recuadro y se ubican en porcentajes.
import { useState } from "react";

const URL = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}";
const W = 512, H = 320; // recuadro lógico (relación 16:10)
const Z_MAX = 16; // el servicio del USGS no tiene mosaicos más allá del nivel 16 (devuelve 404)

function mercator(lon: number, lat: number, z: number): [number, number] {
  const n = 256 * 2 ** z, s = Math.sin((lat * Math.PI) / 180);
  return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
}

export function VistaAerea({ lon, lat, nombre }: { lon: number; lat: number; nombre: string }) {
  const [z, setZ] = useState(16);
  const [cx, cy] = mercator(lon, lat, z);
  const x0 = cx - W / 2, y0 = cy - H / 2;
  // "Cerca" (nivel 17) usa los mosaicos del 16 ampliados al doble: el USGS no publica más detalle
  const zt = Math.min(z, Z_MAX), lado = 256 * 2 ** (z - zt);
  const mosaicos: { x: number; y: number }[] = [];
  for (let tx = Math.floor(x0 / lado); tx <= Math.floor((x0 + W) / lado); tx++)
    for (let ty = Math.floor(y0 / lado); ty <= Math.floor((y0 + H) / lado); ty++) mosaicos.push({ x: tx, y: ty });
  // metros que abarca el ancho del recuadro, para la escala
  const metros = (W * 40075016 * Math.cos((lat * Math.PI) / 180)) / (256 * 2 ** z);
  return (
    <figure className="grid gap-1.5">
      {/* overflow-clip (no hidden): un contenedor "hidden" igual se puede desplazar al hacer foco y el punto dejaba de quedar centrado */}
      <div className="relative aspect-[16/10] w-full overflow-clip rounded-lg bg-[#0b1f3a] ring-1 ring-white/15"
        role="img" aria-label={`Foto aérea alrededor de la terminal ${nombre}`}>
        {mosaicos.map(({ x, y }) => (
          // export estático: los mosaicos vienen del servidor del USGS tal cual
          // eslint-disable-next-line @next/next/no-img-element
          <img key={`${z}-${x}-${y}`} alt="" loading="lazy" decoding="async" draggable={false}
            src={URL.replace("{z}", String(zt)).replace("{y}", String(y)).replace("{x}", String(x))}
            className="absolute max-w-none select-none"
            style={{ left: `${((x * lado - x0) / W) * 100}%`, top: `${((y * lado - y0) / H) * 100}%`, width: `${(lado / W) * 100}%`, height: `${(lado / H) * 100}%` }} />
        ))}
        {/* punto de la terminal según la EIA */}
        <span aria-hidden className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#f08a4b] shadow-[0_0_0_2px_rgba(0,0,0,.6)]" />
        <div className="absolute right-2 top-2 flex gap-1">
          {[15, 16, 17].map((n) => (
            <button key={n} type="button" onClick={() => setZ(n)} aria-pressed={z === n}
              className={`rounded px-2 py-0.5 text-[11px] font-semibold ${z === n ? "bg-[#f08a4b] text-[#05080f]" : "bg-black/70 text-white hover:bg-black/90"}`}>
              {n === 15 ? "Lejos" : n === 16 ? "Medio" : "Cerca"}
            </button>
          ))}
        </div>
        <span className="absolute bottom-1.5 left-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-white">ancho de la foto ≈ {new Intl.NumberFormat("es-AR").format(Math.round(metros / 100) * 100)} m</span>
      </div>
      <figcaption className="text-[10px] text-[#9db7dd]">
        Foto aérea: USGS The National Map, ortoimágenes USDA NAIP (dominio público); puede ser de un vuelo de años anteriores.
        El círculo marca la coordenada que publica la EIA (EIA-815); en algunos casos queda a unos metros del predio.
      </figcaption>
    </figure>
  );
}
