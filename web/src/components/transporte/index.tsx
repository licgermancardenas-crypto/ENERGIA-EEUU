"use client";

// "Cómo viaja el petróleo": movimientos de crudo entre las cinco regiones (PADD) por ducto, barco y tren.
// Mapa con las regiones y flechas entre ellas (grosor = volumen del año, color = medio), barras apiladas
// por año y ranking de rutas. Contornos y posiciones vienen proyectados desde el servidor (sin d3 acá).
// El trazo que avanza sobre las flechas es una animación ILUSTRATIVA (no son cargamentos reales).
import { useMemo, useState } from "react";

import { useModoMapa } from "../modo-mapa";

export type Modo = "ducto" | "barco" | "tren";
export interface DatosTransporte {
  anios: string[]; parcial: string | null; // último año incompleto (por ejemplo "2026": ene. a ago.)
  mesesParcial: string;
  regiones: { k: string; nombre: string; xy: [number, number]; color: string }[];
  contornos: { k: string; d: string }[]; // estados agrupados por región
  rutas: { o: string; d: string; modo: Modo; anual: Record<string, number> }[]; // crudo, miles de b/d promedio del año
  rutasProd: { o: string; d: string; modo: Modo; anual: Record<string, number> }[]; // productos refinados (total)
  ancho: number; alto: number;
}

const COLOR: Record<Modo, string> = { ducto: "#f08a4b", barco: "#5fb3e6", tren: "#c9a227" };
const NOMBRE: Record<Modo, string> = { ducto: "Ducto", barco: "Buque tanque y barcaza", tren: "Tren" };
const fmt = (v: number) => new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(v);

/** Flecha curva de a hacia b (se curva siempre hacia la misma mano: ida y vuelta no se pisan). */
function curva(a: [number, number], b: [number, number], desvio: number) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / l) * desvio, cy = my + (dx / l) * desvio;
  return { d: `M${a[0]},${a[1]} Q${cx},${cy} ${b[0]},${b[1]}`, punta: [b[0] - (b[0] - cx) * 0.12, b[1] - (b[1] - cy) * 0.12] as [number, number], c: [cx, cy] as [number, number] };
}

export function TransporteCrudo({ datos }: { datos: DatosTransporte }) {
  const modo = useModoMapa();
  const animar = !!modo && !modo.movimientoReducido;
  const [anio, setAnio] = useState(datos.anios.at(-1)!);
  const [filtro, setFiltro] = useState<Modo | "todos">("todos");
  const [carga, setCarga] = useState<"crudo" | "productos">("crudo");
  const rutas = carga === "crudo" ? datos.rutas : datos.rutasProd;
  const reg = useMemo(() => new Map(datos.regiones.map((r) => [r.k, r])), [datos.regiones]);

  const delAnio = useMemo(() => rutas.map((r) => ({ ...r, v: r.anual[anio] ?? 0 }))
    .filter((r) => r.v > 0.5 && (filtro === "todos" || r.modo === filtro)), [rutas, anio, filtro]);
  // misma escala para crudo y productos: los grosores se pueden comparar al cambiar de carga
  const maxRuta = useMemo(() => Math.max(1, ...[...datos.rutas, ...datos.rutasProd].flatMap((r) => Object.values(r.anual))), [datos.rutas, datos.rutasProd]);
  const totales = useMemo(() => datos.anios.map((a) => {
    const t: Record<Modo, number> = { ducto: 0, barco: 0, tren: 0 };
    for (const r of rutas) t[r.modo] += r.anual[a] ?? 0;
    return { a, ...t, total: t.ducto + t.barco + t.tren };
  }), [rutas, datos.anios]);
  const tot = totales.find((t) => t.a === anio)!;
  const picoTren = totales.reduce((p, q) => (q.tren / q.total > p.tren / p.total ? q : p));
  const ultimoCompleto = [...totales].reverse().find((t) => t.a !== datos.parcial)!;
  const maxTotal = Math.max(...totales.map((t) => t.total));
  const esParcial = anio === datos.parcial;

  // barras apiladas por año
  const BW = 720, BH = 220, M = { l: 44, r: 8, t: 10, b: 22 };
  const paso = (BW - M.l - M.r) / datos.anios.length;
  const y = (v: number) => M.t + (1 - v / maxTotal) * (BH - M.t - M.b);
  const ticks = [0, 1000, 2000, 3000, 4000].filter((t) => t <= maxTotal);

  return (
    <div className="grid gap-4 text-white">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <figure className="relative rounded-xl bg-[#070b16] p-3 ring-1 ring-white/10">
          <div aria-live="polite" className="pointer-events-none absolute left-5 top-4">
            <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">{carga === "crudo" ? "CRUDO" : "PRODUCTOS REFINADOS"} ENTRE REGIONES DE EE. UU.</p>
            <p className="cifra text-4xl font-semibold">{anio}{esParcial && <span className="ml-2 text-sm font-normal text-[#b9a999]">{datos.mesesParcial}</span>}</p>
            <p className="cifra text-sm text-[#e9dccf]"><b className="text-white">{fmt(tot.total)}</b> miles de barriles por día · {fmt(tot.ducto / tot.total * 100)} % por ducto</p>
          </div>
          <svg viewBox={`0 0 ${datos.ancho} ${datos.alto}`} className="h-auto w-full" role="img"
            aria-label={`Mapa de las cinco regiones petroleras de EE. UU. con los movimientos de crudo entre ellas en ${anio}. El ranking de rutas está al costado.`}>
            <defs>
              {(Object.keys(COLOR) as Modo[]).map((m) => (
                // punta de tamaño fijo (no crece con el grosor de la línea, así no tapa los nombres)
                <marker key={m} id={`punta-${m}`} viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="13" markerHeight="13" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10 z" fill={COLOR[m]} />
                </marker>
              ))}
            </defs>
            {datos.contornos.map((c) => (
              <path key={c.k} d={c.d} fill={reg.get(c.k)?.color ?? "#0d1526"} fillOpacity={0.55} stroke="#2a3a58" strokeWidth={0.6} />
            ))}
            {delAnio.slice().sort((p, q) => q.v - p.v).map((r) => {
              const a = reg.get(r.o)!.xy, b = reg.get(r.d)!.xy;
              const desvio = r.modo === "ducto" ? 40 : r.modo === "barco" ? 80 : 120;
              const c = curva(a, b, desvio);
              const w = 1.2 + 16 * Math.sqrt(r.v / maxRuta);
              return (
                <g key={`${r.o}-${r.d}-${r.modo}`}>
                  <path d={c.d} fill="none" stroke={COLOR[r.modo]} strokeOpacity={0.75} strokeWidth={w} strokeLinecap="round" markerEnd={`url(#punta-${r.modo})`}>
                    <title>{`${reg.get(r.o)!.nombre} → ${reg.get(r.d)!.nombre} por ${r.modo}: ${fmt(r.v)} mil b/d`}</title>
                  </path>
                  {animar && <path d={c.d} fill="none" stroke="#fff4e6" strokeOpacity={0.8} strokeWidth={Math.max(1, w * 0.35)} strokeLinecap="round" className="flujo-ilustrativo" />}
                </g>
              );
            })}
            {datos.regiones.map((r) => (
              <g key={r.k}>
                <circle cx={r.xy[0]} cy={r.xy[1]} r={6} fill="#fff" stroke="#05080f" strokeWidth={2} />
                <text x={r.xy[0]} y={r.xy[1] - 12} textAnchor="middle" fontSize={15} fontWeight={600} fill="#fff" stroke="#05080f" strokeWidth={4} paintOrder="stroke">{r.nombre}</text>
              </g>
            ))}
          </svg>
          <figcaption className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#b9a999]">
            {carga === "productos" && <span className="w-full">Productos refinados: nafta, diésel, jet y el resto. Por tren, la EIA no publica un total: se calcula como su total combinado menos ducto y barco.</span>}
            {(Object.keys(COLOR) as Modo[]).map((m) => (
              <span key={m} className="inline-flex items-center gap-1.5"><span className="inline-block h-1 w-5 rounded" style={{ background: COLOR[m] }} />{NOMBRE[m]}</span>
            ))}
            <span>Grosor proporcional al volumen del año. El trazo que avanza es una animación ilustrativa, no son cargamentos reales.</span>
          </figcaption>
        </figure>

        <div className="grid content-start gap-4">
          <div className="grid gap-3 rounded-xl bg-[#070b16] p-4 ring-1 ring-white/10">
            <label className="grid gap-1 text-xs text-[#b9a999]">
              Año
              <input type="range" min={0} max={datos.anios.length - 1} value={datos.anios.indexOf(anio)} className="w-full accent-[#f08a4b]"
                aria-valuetext={anio} onChange={(e) => setAnio(datos.anios[Number(e.target.value)])} />
            </label>
            <div className="flex justify-between text-[11px] text-[#b9a999]"><span>{datos.anios[0]}</span><span>{datos.anios.at(-1)}{datos.parcial ? " (parcial)" : ""}</span></div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Qué se transporta">
              {([["crudo", "Crudo"], ["productos", "Productos refinados"]] as const).map(([k, n]) => (
                <button key={k} type="button" onClick={() => setCarga(k)} aria-pressed={carga === k}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ${carga === k ? "bg-[#c4531a] ring-[#f08a4b]" : "ring-white/20 hover:ring-white/50"}`}>
                  {n}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Medio de transporte">
              {(["todos", "ducto", "barco", "tren"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setFiltro(m)} aria-pressed={filtro === m}
                  className={`rounded-md px-2.5 py-1 text-xs ring-1 ${filtro === m ? "bg-white/15 ring-white/60" : "ring-white/20 hover:ring-white/50"}`}>
                  {m === "todos" ? "Todos" : NOMBRE[m]}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-xl bg-[#070b16] p-4 ring-1 ring-white/10">
            <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">RUTAS MÁS CARGADAS · {anio}</p>
            <p className="text-xs text-[#b9a999]">miles de barriles por día, promedio del año{esParcial ? ` (${datos.mesesParcial})` : ""}</p>
            <ol className="mt-2 grid gap-1.5 text-xs">
              {delAnio.slice().sort((p, q) => q.v - p.v).slice(0, 8).map((r) => (
                <li key={`${r.o}-${r.d}-${r.modo}`} className="grid grid-cols-[minmax(0,1fr)_64px] items-center gap-2">
                  <span className="min-w-0">
                    <span className="block truncate text-[#e9dccf]">{reg.get(r.o)!.nombre} → {reg.get(r.d)!.nombre} <span className="text-[#9db7dd]">· {r.modo}</span></span>
                    <span className="mt-0.5 block h-1.5 rounded-sm" style={{ width: `${(r.v / maxRuta) * 100}%`, background: COLOR[r.modo] }} />
                  </span>
                  <span className="cifra text-right">{fmt(r.v)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <figure className="rounded-xl bg-[#070b16] p-4 ring-1 ring-white/10">
        <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">CÓMO SE REPARTE ENTRE MEDIOS, AÑO POR AÑO</p>
        <p className="text-xs text-[#b9a999]">miles de barriles por día movidos entre regiones (promedio del año)</p>
        <svg viewBox={`0 0 ${BW} ${BH}`} className="mt-2 h-auto w-full" role="img"
          aria-label="Barras apiladas por año del crudo movido entre regiones por ducto, barco y tren, desde 2010">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.l} x2={BW - M.r} y1={y(t)} y2={y(t)} stroke="#1d2a44" />
              <text x={M.l - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#9db7dd">{fmt(t)}</text>
            </g>
          ))}
          {totales.map((t, i) => {
            const x = M.l + i * paso + paso * 0.15, w = paso * 0.7;
            let acum = 0;
            return (
              <g key={t.a} onClick={() => setAnio(t.a)} className="cursor-pointer" opacity={t.a === anio ? 1 : 0.6}>
                {(["ducto", "barco", "tren"] as Modo[]).map((m) => {
                  const y0 = y(acum), y1 = y(acum + t[m]);
                  acum += t[m];
                  return <rect key={m} x={x} y={y1} width={w} height={Math.max(0, y0 - y1)} fill={COLOR[m]} />;
                })}
                <title>{`${t.a}${t.a === datos.parcial ? ` (${datos.mesesParcial})` : ""}: ${fmt(t.total)} mil b/d · ducto ${fmt(t.ducto)}, barco ${fmt(t.barco)}, tren ${fmt(t.tren)}`}</title>
                <text x={x + w / 2} y={BH - 6} textAnchor="middle" fontSize={10} fill={t.a === anio ? "#fff" : "#9db7dd"}>{`'${t.a.slice(2)}`}</text>
              </g>
            );
          })}
        </svg>
        <figcaption className="mt-1 text-[11px] text-[#b9a999]">
          Tocá un año para verlo en el mapa. El año en que el tren pesó más fue {picoTren.a}, con el {fmt(picoTren.tren / picoTren.total * 100)} % del total;
          en {ultimoCompleto.a} fue el {fmt(ultimoCompleto.tren / ultimoCompleto.total * 100)} %. {datos.parcial ? `${datos.parcial}: ${datos.mesesParcial}` : ""}
        </figcaption>
      </figure>
    </div>
  );
}
