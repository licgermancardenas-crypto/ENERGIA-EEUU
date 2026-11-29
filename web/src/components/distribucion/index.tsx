"use client";

// "¿Cómo llega a tu ciudad?": mapa de las terminales de distribución de productos (EIA-815) y buscador.
// Al elegir una localidad (Census) muestra la terminal, el poliducto y la refinería MÁS CERCANOS EN EL
// MAPA y de dónde recibe productos su región. Son cercanías geográficas: no dicen quién abastece de
// verdad a cada ciudad (eso no es dato público). Los archivos grandes se bajan recién al buscar.
import { geoAlbersUsa } from "d3-geo";
import { useMemo, useRef, useState } from "react";

import { ESTADOS, REGIONES_PADD } from "@/lib/estados-us";

import { VistaAerea } from "./vista-aerea";

export interface DatosDistribucion {
  ancho: number; alto: number; escala: number; traslado: [number, number];
  contorno: string; poliductos: string;
  terminales: [number, number][]; // posiciones ya proyectadas (las que caen en el mapa)
}
type Ciudad = [string, string, number, number]; // nombre, estado, lat, lon
interface Cargado {
  ciudades: Ciudad[];
  terminales: { lon: number; lat: number; empresa: string; sitio: string; ciudad: string; estado: string }[];
  poliductos: { operador: string; nombre: string; puntos: [number, number][] }[];
  refinerias: { empresa: string; sitio: string; estado: string; bcd: number; lon: number; lat: number }[];
  transporte: { meses: string[]; regiones: Record<string, string>; productos: { rutas: { o: string; d: string; modo: string; v: (number | null)[] }[] } };
}

const fmt = (v: number, d = 0) => new Intl.NumberFormat("es-AR", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const RAD = Math.PI / 180;
function km(a: [number, number], b: [number, number]) { // haversine, [lon, lat]
  const dLat = (b[1] - a[1]) * RAD, dLon = (b[0] - a[0]) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
/** distancia de un punto a un tramo (aproximación plana local, sobra para decenas o cientos de km) */
function kmTramo(p: [number, number], a: [number, number], b: [number, number]) {
  const k = Math.cos(p[1] * RAD);
  const ax = (a[0] - p[0]) * k, ay = a[1] - p[1], bx = (b[0] - p[0]) * k, by = b[1] - p[1];
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy) * 111.2;
}

export function DistribucionCiudad({ datos }: { datos: DatosDistribucion }) {
  const [texto, setTexto] = useState("");
  const [carga, setCarga] = useState<Cargado | null>(null);
  const [error, setError] = useState(false);
  const [ciudad, setCiudad] = useState<Ciudad | null>(null);
  const pedido = useRef(false);
  const proy = useMemo(() => geoAlbersUsa().scale(datos.escala).translate(datos.traslado), [datos.escala, datos.traslado]);

  const cargar = () => {
    if (pedido.current) return;
    pedido.current = true;
    const j = (u: string) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
    Promise.all([j("/data/ciudades.json"), j("/data/petroleo/terminales.json"), j("/data/petroleo/poliductos.json"),
      j("/data/geo/refinerias.json"), j("/data/transporte.json")])
      .then(([c, t, p, r, tr]) => setCarga({
        ciudades: c.filas,
        terminales: t.features.map((f: { geometry: { coordinates: [number, number] }; properties: Record<string, string> }) =>
          ({ lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], ...f.properties })),
        poliductos: p.features.map((f: { geometry: { type: string; coordinates: unknown }; properties: { operador: string; nombre: string } }) => ({
          ...f.properties, puntos: (f.geometry.type === "LineString" ? f.geometry.coordinates : (f.geometry.coordinates as [number, number][][]).flat()) as [number, number][] })),
        refinerias: r.refinerias.filter((x: { lon: number | null }) => x.lon != null),
        transporte: tr,
      }))
      .catch(() => setError(true));
  };

  const opciones = useMemo(() => {
    if (!carga || texto.trim().length < 2) return [];
    const q = sinTildes(texto.trim());
    const empieza: Ciudad[] = [], contiene: Ciudad[] = [];
    for (const c of carga.ciudades) {
      const n = sinTildes(c[0]);
      if (n.startsWith(q)) empieza.push(c); else if (n.includes(q)) contiene.push(c);
      if (empieza.length >= 12) break;
    }
    return [...empieza, ...contiene].slice(0, 12);
  }, [carga, texto]);

  const res = useMemo(() => {
    if (!carga || !ciudad) return null;
    const p: [number, number] = [ciudad[3], ciudad[2]];
    const terms = carga.terminales.map((t) => ({ t, d: km(p, [t.lon, t.lat]) })).sort((a, b) => a.d - b.d);
    let poli = { d: Infinity, operador: "", nombre: "" };
    for (const l of carga.poliductos) for (let i = 1; i < l.puntos.length; i++) {
      const d = kmTramo(p, l.puntos[i - 1], l.puntos[i]);
      if (d < poli.d) poli = { d, operador: l.operador, nombre: l.nombre };
    }
    const refi = carga.refinerias.map((r) => ({ r, d: km(p, [r.lon, r.lat]) })).sort((a, b) => a.d - b.d)[0];
    // productos que recibe su región desde otras regiones, último año completo
    const padd = ESTADOS[ciudad[1]]?.padd;
    const reg = padd && padd <= 5 ? `R${padd}0` : null;
    const tr = carga.transporte;
    const anios = [...new Set(tr.meses.map((m) => m.slice(0, 4)))].filter((a) => tr.meses.filter((m) => m.startsWith(a)).length === 12);
    const anio = anios.at(-1)!;
    const dias = Number(anio) % 4 === 0 ? 366 : 365;
    const entradas = new Map<string, number>();
    if (reg) for (const r of tr.productos.rutas) if (r.d === reg) {
      const v = r.v.reduce<number>((s, x, j) => s + (tr.meses[j].startsWith(anio) ? x ?? 0 : 0), 0) / dias;
      entradas.set(`${r.o}|${r.modo}`, (entradas.get(`${r.o}|${r.modo}`) ?? 0) + v);
    }
    const totalEntra = [...entradas.values()].reduce((s, v) => s + v, 0);
    const principal = [...entradas].sort((a, b) => b[1] - a[1])[0];
    return { terms, cerca50: terms.filter((x) => x.d <= 50).length, poli, refi, padd, reg, anio, totalEntra, principal, regiones: tr.regiones };
  }, [carga, ciudad]);

  const xy = ciudad ? proy([ciudad[3], ciudad[2]]) : null;
  const xyTerm = res ? proy([res.terms[0].t.lon, res.terms[0].t.lat]) : null;
  const xyRef = res?.refi ? proy([res.refi.r.lon, res.refi.r.lat]) : null;
  const elegir = (c: Ciudad) => { setCiudad(c); setTexto(`${c[0]}, ${c[1]}`); };

  return (
    <div className="grid gap-4 text-white lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <figure className="rounded-xl bg-[#070b16] p-3 ring-1 ring-white/10">
        <svg viewBox={`0 0 ${datos.ancho} ${datos.alto}`} className="h-auto w-full" role="img"
          aria-label="Mapa de EE. UU. con las terminales de distribución de productos de petróleo y los poliductos">
          <path d={datos.contorno} fill="#0d1526" stroke="#2a3a58" strokeWidth={0.6} />
          <path d={datos.poliductos} fill="none" stroke="#8a6fd6" strokeOpacity={0.7} strokeWidth={1.1} />
          {datos.terminales.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.8} fill="#f08a4b" fillOpacity={0.75} />)}
          {xy && xyTerm && <line x1={xy[0]} y1={xy[1]} x2={xyTerm[0]} y2={xyTerm[1]} stroke="#fff" strokeDasharray="3 3" strokeWidth={1.2} />}
          {xy && xyRef && <line x1={xy[0]} y1={xy[1]} x2={xyRef[0]} y2={xyRef[1]} stroke="#5fb3e6" strokeDasharray="3 3" strokeWidth={1.2} />}
          {xyRef && <rect x={xyRef[0] - 5} y={xyRef[1] - 5} width={10} height={10} fill="#5fb3e6" stroke="#fff" strokeWidth={1.2} />}
          {xy && <circle cx={xy[0]} cy={xy[1]} r={7} fill="#fff" stroke="#05080f" strokeWidth={2.5} />}
        </svg>
        <figcaption className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#b9a999]">
          <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full bg-[#f08a4b]" />Terminal de distribución (EIA-815)</span>
          <span className="inline-flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-[#8a6fd6]" />Poliducto de productos (EIA)</span>
          {ciudad && <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 bg-[#5fb3e6]" />Refinería más cercana</span>}
          <span>Alaska y Hawái van en recuadros, a otra escala. Puerto Rico, Islas Vírgenes y Guam no entran en el mapa (sí en el buscador).</span>
        </figcaption>
      </figure>

      <div className="grid content-start gap-4">
        <div className="rounded-xl bg-[#070b16] p-4 ring-1 ring-white/10">
          <label htmlFor="ciudad" className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">¿CÓMO LLEGA A TU CIUDAD?</label>
          <input id="ciudad" type="search" autoComplete="off" value={texto} onFocus={cargar}
            onChange={(e) => { cargar(); setTexto(e.target.value); setCiudad(null); }}
            placeholder="Escribí una ciudad, por ejemplo Denver"
            className="mt-2 w-full rounded-lg bg-[#0b1f3a] px-3 py-2 text-sm text-white ring-1 ring-[#23446f] placeholder:text-[#7f93b2] focus:outline-none focus:ring-2 focus:ring-[#5fb3e6]" />
          {error && <p className="mt-2 text-xs text-[#f0a347]">No se pudieron cargar los datos del buscador. Probá de nuevo en un momento.</p>}
          {!carga && texto.length > 0 && !error && <p className="mt-2 text-xs text-[#9db7dd]">Cargando 32.333 localidades…</p>}
          {!ciudad && opciones.length > 0 && (
            <ul className="mt-2 grid max-h-64 gap-0.5 overflow-auto text-sm" role="listbox" aria-label="Localidades">
              {opciones.map((c) => (
                <li key={`${c[0]}-${c[1]}-${c[2]}`}>
                  <button type="button" onClick={() => elegir(c)} className="w-full rounded px-2 py-1 text-left hover:bg-white/10 focus-visible:bg-white/10">
                    {c[0]} <span className="text-[#9db7dd]">· {ESTADOS[c[1]]?.es ?? c[1]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {carga && !ciudad && texto.trim().length >= 2 && opciones.length === 0 && <p className="mt-2 text-xs text-[#9db7dd]">No encontramos esa localidad en la lista del Census.</p>}
        </div>

        {res && ciudad && (
          <div className="grid gap-3 rounded-xl bg-[#070b16] p-4 text-sm ring-1 ring-white/10" aria-live="polite">
            <p className="text-lg font-semibold">{ciudad[0]} · {ESTADOS[ciudad[1]]?.es ?? ciudad[1]}</p>
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">TERMINAL DE DISTRIBUCIÓN MÁS CERCANA</p>
              <p><b>{res.terms[0].t.empresa}</b> · {res.terms[0].t.sitio}, {res.terms[0].t.ciudad}</p>
              <p className="text-[#9db7dd]">a <span className="cifra text-white">{fmt(res.terms[0].d)}</span> km en línea recta · {res.cerca50 === 1 ? "1 terminal" : `${fmt(res.cerca50)} terminales`} a menos de 50 km</p>
              <div className="mt-2">
                <VistaAerea key={`${res.terms[0].t.lon},${res.terms[0].t.lat}`} lon={res.terms[0].t.lon} lat={res.terms[0].t.lat} nombre={`${res.terms[0].t.empresa} · ${res.terms[0].t.sitio}`} />
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-[#8a6fd6]">POLIDUCTO MÁS CERCANO</p>
              <p>{res.poli.operador}{res.poli.nombre && res.poli.nombre !== res.poli.operador ? ` (${res.poli.nombre})` : ""}</p>
              <p className="text-[#9db7dd]">a <span className="cifra text-white">{fmt(res.poli.d)}</span> km</p>
            </div>
            {res.refi && (
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-[#5fb3e6]">REFINERÍA MÁS CERCANA</p>
                <p>{res.refi.r.empresa} · {res.refi.r.sitio}, {ESTADOS[res.refi.r.estado]?.es ?? res.refi.r.estado}</p>
                <p className="text-[#9db7dd]">a <span className="cifra text-white">{fmt(res.refi.d)}</span> km · {fmt(res.refi.r.bcd)} barriles por día de capacidad</p>
              </div>
            )}
            {res.reg && res.principal && (
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-[#c9a227]">SU REGIÓN: {REGIONES_PADD[res.padd!].toUpperCase()}</p>
                <p>En {res.anio} recibió de otras regiones <span className="cifra">{fmt(res.totalEntra)}</span> miles de barriles por día de productos refinados;
                  la mayor entrada vino de {res.regiones[res.principal[0].split("|")[0]]} por {res.principal[0].split("|")[1]} ({fmt(res.principal[1])} mil b/d).</p>
              </div>
            )}
            <p className="text-[11px] text-[#9db7dd]">
              Son cercanías en el mapa, no contratos: no sabemos qué terminal abastece de verdad a cada estación de servicio (no es dato público).
              El último tramo, de la terminal a la estación, suele hacerse en camión cisterna.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
