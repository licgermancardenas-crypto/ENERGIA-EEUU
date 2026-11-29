"use client";

// Timelapse "La revolución del shale": producción mensual de crudo por estado (EIA) de 2005 a hoy.
// Mapa con círculos proporcionales (la producción es una magnitud: no se pinta el estado) y una
// carrera de barras con los 10 mayores productores del mes. Los contornos y las posiciones vienen
// proyectados desde el servidor (Albers USA), así que acá no hay d3 ni librerías de mapas.
// Movimiento reducido: arranca en el último mes y no se reproduce solo.
import { useCallback, useEffect, useMemo, useState } from "react";

import { useModoMapa } from "../modo-mapa";

export interface DatosShale {
  meses: string[];
  nacional: (number | null)[];
  series: { k: string; nombre: string; valores: (number | null)[]; xy: [number, number] | null }[];
  contorno: string;
  ancho: number; alto: number;
  fuente: string; fechaDescarga: string;
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const mesLargo = (p: string) => `${MESES[Number(p.slice(5, 7)) - 1]} de ${p.slice(0, 4)}`;
const fmt = (v: number) => new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(v);
const TOP = 10, FILA = 30, R_MAX = 46;
const PASO_MS = 140; // un mes cada 140 ms: 2005 a hoy en ~36 s

export function ShaleTimelapse({ datos }: { datos: DatosShale }) {
  const modo = useModoMapa();
  const animar = !!modo && !modo.movimientoReducido;
  const ultimo = datos.meses.length - 1;
  // null = el usuario todavía no tocó nada: con movimiento permitido se reproduce desde 2005;
  // con movimiento reducido queda quieto en el último mes
  const [elegido, setI] = useState<number | null>(null);
  const [pedido, setJugando] = useState<boolean | null>(null);
  const jugando = pedido ?? animar;
  const i = elegido ?? (modo && !animar ? ultimo : 0);
  const [velocidad, setVelocidad] = useState(1);

  useEffect(() => {
    if (!jugando) return;
    const t = setInterval(() => {
      setI((x) => {
        const actual = x ?? 0;
        if (actual >= ultimo) { setJugando(false); return actual; }
        return actual + 1;
      });
    }, PASO_MS / velocidad);
    return () => clearInterval(t);
  }, [jugando, velocidad, ultimo]);

  const alternar = useCallback(() => {
    if (!jugando && i >= ultimo) setI(0); // al final, "reproducir" vuelve a empezar
    setJugando(!jugando);
  }, [jugando, i, ultimo]);

  const max = useMemo(() => Math.max(...datos.series.flatMap((s) => s.valores.map((v) => v ?? 0))), [datos.series]);
  const filas = useMemo(() => {
    const orden = datos.series.map((s) => ({ s, v: s.valores[i] })).filter((x) => x.v != null)
      .sort((a, b) => (b.v ?? 0) - (a.v ?? 0));
    return new Map(orden.map((x, rank) => [x.s.k, rank]));
  }, [datos.series, i]);
  const nac = datos.nacional[i];
  // la transición dura menos que un paso (140 ms): las barras no se pisan al reordenarse
  const transicion = animar ? "transition-all duration-100 ease-out" : "";

  return (
    <div className="grid gap-4 text-white lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      {/* mapa */}
      <figure className="relative rounded-xl bg-[#070b16] p-3 ring-1 ring-white/10">
        <div aria-live="polite" className="pointer-events-none absolute left-5 top-4">
          <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">PRODUCCIÓN DE CRUDO · EE. UU.</p>
          <p className="cifra text-3xl font-semibold lg:text-4xl">{mesLargo(datos.meses[i])}</p>
          {nac != null && <p className="cifra text-sm text-[#e9dccf]">Total del país: <b className="text-white">{fmt(nac)}</b> miles de barriles por día</p>}
        </div>
        <svg viewBox={`0 0 ${datos.ancho} ${datos.alto}`} className="h-auto w-full" role="img"
          aria-label={`Mapa de EE. UU. con la producción de crudo por estado en ${mesLargo(datos.meses[i])}.`}>
          <path d={datos.contorno} fill="#0d1526" stroke="#2a3a58" strokeWidth={0.7} />
          {datos.series.map((s) => {
            const v = s.valores[i];
            if (!s.xy || v == null || v <= 0) return null;
            const r = Math.max(1.5, Math.sqrt(v / max) * R_MAX);
            const top = (filas.get(s.k) ?? 99) < 5;
            return (
              <g key={s.k}>
                <circle cx={s.xy[0]} cy={s.xy[1]} r={r} fill={s.k === "GOM" ? "#5fb3e6" : "#f08a4b"} fillOpacity={0.55}
                  stroke="#ffe2be" strokeOpacity={0.8} strokeWidth={0.8} />
                {top && <text x={s.xy[0]} y={s.xy[1] + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill="#fff">{s.k === "GOM" ? "Golfo" : s.k}</text>}
              </g>
            );
          })}
        </svg>
        <figcaption className="mt-1 text-[11px] text-[#b9a999]">
          Área del círculo proporcional a la producción del mes. En celeste, el Golfo de México federal (offshore), que no pertenece a ningún estado.
        </figcaption>
      </figure>

      {/* carrera de barras */}
      <div className="rounded-xl bg-[#070b16] p-4 ring-1 ring-white/10">
        <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">LOS 10 MAYORES PRODUCTORES DEL MES</p>
        <p className="text-xs text-[#b9a999]">miles de barriles por día</p>
        <ol className="relative mt-3" style={{ height: TOP * FILA }} aria-label={`Ranking de ${mesLargo(datos.meses[i])}`}>
          {datos.series.map((s) => {
            const rank = filas.get(s.k) ?? 99, v = s.valores[i] ?? 0, visible = rank < TOP;
            return (
              <li key={s.k} aria-hidden={!visible}
                className={`absolute inset-x-0 flex h-[26px] items-center gap-2 text-xs ${transicion} ${visible ? "opacity-100" : "opacity-0"}`}
                style={{ transform: `translateY(${Math.min(rank, TOP) * FILA}px)` }}>
                <span className="w-[92px] shrink-0 truncate text-right text-[#e9dccf]">{s.nombre}</span>
                <span className={`h-full rounded-sm ${transicion}`}
                  style={{ width: `${(v / max) * 72}%`, background: s.k === "GOM" ? "#5fb3e6" : "#f08a4b" }} />
                <span className="cifra shrink-0 text-white">{fmt(v)}</span>
              </li>
            );
          })}
        </ol>

        {/* controles */}
        <div className="mt-5 grid gap-2">
          <div className="flex items-center gap-2">
            <button type="button" onClick={alternar}
              className="rounded-lg bg-[#c4531a] px-4 py-1.5 text-sm font-semibold hover:bg-[#d8652a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              {jugando ? "Pausa" : i >= ultimo ? "Ver de nuevo" : "Reproducir"}
            </button>
            {[1, 2, 4].map((x) => (
              <button key={x} type="button" onClick={() => setVelocidad(x)} aria-pressed={velocidad === x}
                className={`rounded-md px-2 py-1 text-xs ring-1 ${velocidad === x ? "bg-white/15 ring-white/60" : "ring-white/20 hover:ring-white/50"}`}>
                {x}×
              </button>
            ))}
          </div>
          <label className="grid gap-1 text-xs text-[#b9a999]">
            Mes
            <input type="range" min={0} max={ultimo} value={i} className="w-full accent-[#f08a4b]"
              aria-valuetext={mesLargo(datos.meses[i])}
              onChange={(e) => { setJugando(false); setI(Number(e.target.value)); }} />
          </label>
          <div className="flex justify-between text-[11px] text-[#b9a999]"><span>{mesLargo(datos.meses[0])}</span><span>{mesLargo(datos.meses[ultimo])}</span></div>
        </div>
      </div>
    </div>
  );
}
