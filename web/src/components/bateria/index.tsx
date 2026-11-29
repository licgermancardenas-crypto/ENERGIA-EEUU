"use client";

// "La batería del país": gas almacenado bajo tierra por región, semana a semana (EIA).
// Cada tanque se llena según el nivel de la semana respecto del MÁXIMO SEMANAL REGISTRADO desde 2015
// en esa región (la EIA no publica una capacidad que sirva de 100 %). El gráfico compara el último
// año con el rango y el promedio de los cinco años anteriores, calculados por el sitio con las
// mismas series semanales (no es el promedio oficial de la EIA). Sin librerías: SVG propio.
import { useEffect, useMemo, useState } from "react";

import { useModoMapa } from "../modo-mapa";

export interface DatosBateria {
  semanas: string[];
  regiones: { k: string; nombre: string; valores: number[]; max: number }[];
  total: { valores: number[]; max: number };
  banda: { semana: string; min: number; max: number; prom: number }[]; // alineada con las últimas 52 semanas
  fuente: string; fechaDescarga: string;
}

const fmt = (v: number) => new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(v);
const dia = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const PASO_MS = 170; // 52 semanas en ~9 s

function Tanque({ nombre, valor, max, grande = false }: { nombre: string; valor: number; max: number; grande?: boolean }) {
  const f = Math.max(0, Math.min(1, valor / max));
  return (
    <figure className="flex flex-col items-center gap-1.5">
      <div className={`relative overflow-hidden rounded-2xl border-2 border-[#5fb3e6]/60 bg-[#0b1f3a]/60 ${grande ? "h-48 w-28" : "h-36 w-20"}`}
        role="img" aria-label={`${nombre}: ${fmt(valor)} Bcf, ${Math.round(f * 100)} % del máximo semanal desde 2015`}>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1f6fd1] to-[#5fb3e6] transition-[height] duration-150 ease-out"
          style={{ height: `${f * 100}%` }} />
        <span className="cifra absolute inset-x-0 top-2 text-center text-sm font-semibold text-white drop-shadow">{Math.round(f * 100)} %</span>
      </div>
      <figcaption className="text-center text-xs leading-tight">
        <span className="block font-semibold text-white">{nombre}</span>
        <span className="cifra text-[#9db7dd]">{fmt(valor)} Bcf</span>
      </figcaption>
    </figure>
  );
}

export function BateriaGas({ datos }: { datos: DatosBateria }) {
  const modo = useModoMapa();
  const animar = !!modo && !modo.movimientoReducido;
  const n = datos.semanas.length, inicioAnio = n - 52;
  const [elegido, setI] = useState<number | null>(null);
  const [pedido, setJugando] = useState<boolean | null>(null);
  const jugando = pedido ?? false; // arranca quieto en la última semana; "Reproducir el último año" anima
  const i = elegido ?? n - 1;

  useEffect(() => {
    if (!jugando) return;
    const t = setInterval(() => setI((x) => {
      const a = x ?? inicioAnio;
      if (a >= n - 1) { setJugando(false); return a; }
      return a + 1;
    }), PASO_MS);
    return () => clearInterval(t);
  }, [jugando, n, inicioAnio]);

  const reproducir = () => {
    if (jugando) { setJugando(false); return; }
    if (!animar) { setI(n - 1); return; }
    setI(inicioAnio); setJugando(true);
  };

  // gráfico del último año contra el rango de los 5 anteriores
  const W = 720, H = 240, M = { l: 48, r: 12, t: 12, b: 24 };
  const ultimo = datos.total.valores.slice(inicioAnio);
  const g = useMemo(() => {
    const vals = [...ultimo, ...datos.banda.flatMap((b) => [b.min, b.max])];
    const lo = Math.floor(Math.min(...vals) / 500) * 500, hi = Math.ceil(Math.max(...vals) / 500) * 500;
    const x = (k: number) => M.l + (k / 51) * (W - M.l - M.r);
    const y = (v: number) => M.t + (1 - (v - lo) / (hi - lo)) * (H - M.t - M.b);
    const linea = (vs: number[]) => vs.map((v, k) => `${k ? "L" : "M"}${x(k).toFixed(1)},${y(v).toFixed(1)}`).join("");
    const area = `${datos.banda.map((b, k) => `${k ? "L" : "M"}${x(k).toFixed(1)},${y(b.max).toFixed(1)}`).join("")}` +
      `${[...datos.banda].reverse().map((b, k) => `L${x(51 - k).toFixed(1)},${y(b.min).toFixed(1)}`).join("")}Z`;
    const ticks = Array.from({ length: (hi - lo) / 500 + 1 }, (_, k) => lo + k * 500);
    return { x, y, linea, area, ticks };
  }, [ultimo, datos.banda, M.l, M.r, M.t, M.b]);
  const k = i - inicioAnio; // posición de la semana elegida en el último año (si cae adentro)

  return (
    <div className="grid gap-4 text-white">
      <div className="rounded-xl bg-[#070b16] p-5 ring-1 ring-white/10">
        <div className="flex flex-wrap items-end justify-between gap-3" aria-live="polite">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-[#5fb3e6]">GAS NATURAL ALMACENADO BAJO TIERRA</p>
            <p className="cifra text-3xl font-semibold">semana al {dia(datos.semanas[i])}</p>
          </div>
          <button type="button" onClick={reproducir}
            className="rounded-lg bg-[#1f6fd1] px-4 py-2 text-sm font-semibold ring-1 ring-[#5fb3e6] hover:bg-[#2f7ddb] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            {jugando ? "Pausa" : "Reproducir el último año"}
          </button>
        </div>
        <div className="mt-5 flex flex-wrap items-end justify-center gap-5">
          <Tanque nombre="Lower 48 (total)" valor={datos.total.valores[i]} max={datos.total.max} grande />
          <span aria-hidden className="mx-1 h-40 w-px bg-white/15 max-sm:hidden" />
          {datos.regiones.map((r) => <Tanque key={r.k} nombre={r.nombre} valor={r.valores[i]} max={r.max} />)}
        </div>
        <label className="mt-5 grid gap-1 text-xs text-[#9db7dd]">
          Semana
          <input type="range" min={0} max={n - 1} value={i} className="w-full accent-[#5fb3e6]" aria-valuetext={`semana al ${dia(datos.semanas[i])}`}
            onChange={(e) => { setJugando(false); setI(Number(e.target.value)); }} />
        </label>
        <div className="flex justify-between text-[11px] text-[#9db7dd]"><span>{dia(datos.semanas[0])}</span><span>{dia(datos.semanas[n - 1])}</span></div>
        <p className="mt-2 text-[11px] text-[#9db7dd]">
          Nivel de cada tanque: porcentaje del máximo semanal registrado en esa región desde 2015 (la EIA no publica una capacidad que sirva de 100 %).
        </p>
      </div>

      <figure className="rounded-xl bg-[#070b16] p-5 ring-1 ring-white/10">
        <p className="text-[11px] font-semibold tracking-wide text-[#5fb3e6]">LOWER 48: EL ÚLTIMO AÑO CONTRA LOS CINCO ANTERIORES</p>
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-auto w-full" role="img"
          aria-label="Gráfico: gas almacenado semanal del último año contra el rango y el promedio de los cinco años anteriores">
          {g.ticks.map((t) => (
            <g key={t}>
              <line x1={M.l} x2={W - M.r} y1={g.y(t)} y2={g.y(t)} stroke="#1d2a44" />
              <text x={M.l - 6} y={g.y(t) + 4} textAnchor="end" fontSize={11} fill="#9db7dd">{fmt(t)}</text>
            </g>
          ))}
          <path d={g.area} fill="#5fb3e6" fillOpacity={0.15} />
          <path d={g.linea(datos.banda.map((b) => b.prom))} fill="none" stroke="#9db7dd" strokeDasharray="4 4" strokeWidth={1.2} />
          <path d={g.linea(ultimo)} fill="none" stroke="#f08a4b" strokeWidth={2.2} />
          {k >= 0 && k < 52 && <circle cx={g.x(k)} cy={g.y(ultimo[k])} r={5} fill="#f08a4b" stroke="#fff" strokeWidth={1.5} />}
          {[0, 13, 26, 39, 51].map((s) => (
            <text key={s} x={g.x(s)} y={H - 6} textAnchor={s === 0 ? "start" : s === 51 ? "end" : "middle"} fontSize={11} fill="#9db7dd">{dia(datos.semanas[inicioAnio + s]).slice(3)}</text>
          ))}
        </svg>
        <figcaption className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#9db7dd]">
          <span className="inline-flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-[#f08a4b]" />Últimas 52 semanas</span>
          <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-4 bg-[#5fb3e6]/30" />Rango de los 5 años anteriores (misma semana)</span>
          <span className="inline-flex items-center gap-1.5"><span className="inline-block h-0 w-4 border-t border-dashed border-[#9db7dd]" />Promedio de esos 5 años</span>
          <span>Rango y promedio calculados por el sitio con las mismas series semanales; pueden diferir levemente del promedio que publica la EIA.</span>
        </figcaption>
      </figure>
    </div>
  );
}
