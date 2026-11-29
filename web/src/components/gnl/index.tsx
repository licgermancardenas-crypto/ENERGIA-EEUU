"use client";

// Globo "El gas de EE. UU. al mundo": exportaciones anuales de GNL por terminal y país (EIA, poe2).
// Canvas 2D con proyección ortográfica (d3-geo). Cada arco va de la terminal de salida al punto de
// referencia del país de destino (no al puerto real); el grosor es proporcional al volumen del año.
// El trazo que avanza sobre los arcos es una animación ILUSTRATIVA (no son barcos ni rutas reales).
// Se puede girar arrastrando; con movimiento reducido no gira solo ni anima los trazos.
import { geoGraticule10, geoOrthographic, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { useEffect, useMemo, useRef, useState } from "react";

import { useModoMapa } from "../modo-mapa";

interface Terminal { k: string; nombre: string; lon: number; lat: number; aprox: boolean }
interface Pais { nombre: string; lon: number; lat: number; referencia?: string }
interface Flujos {
  fuente: string; fecha_descarga: string; anios: string[]; terminales: Terminal[];
  paises: Record<string, Pais>; flujos: { t: string; p: string; v: Record<string, number> }[];
  total_por_pais: Record<string, Record<string, number>>;
}
type Mundo = { type: "FeatureCollection"; features: { properties: { k: string }; geometry: GeoPermissibleObjects }[] };

const fmt = (v: number, d = 0) => new Intl.NumberFormat("es-AR", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const OTROS: Terminal = { k: "OTROS", nombre: "Otros puntos (camión o contenedor)", lon: -97, lat: 30, aprox: true };
// la EIA publica para algunos países (2019-2022) un total mayor que la suma de sus filas por terminal:
// esa diferencia sale de un punto de referencia en la Costa del Golfo y se rotula como no informada
const SIN_TERMINAL: Terminal = { k: "SIN_TERMINAL", nombre: "Terminal no informada por la EIA", lon: -92.5, lat: 29.6, aprox: true };

export function GloboGNL() {
  const modo = useModoMapa();
  const animar = !!modo && !modo.movimientoReducido;
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [datos, setDatos] = useState<{ f: Flujos; m: Mundo } | null>(null);
  const [anio, setAnio] = useState<string | null>(null);
  const rot = useRef<[number, number]>([60, -25]); // vista inicial: el Atlántico, de EE. UU. a Europa
  const arrastre = useRef<{ x: number; y: number; r: [number, number] } | null>(null);

  useEffect(() => {
    let vivo = true;
    Promise.all([fetch("/data/gnl/flujos.json").then((r) => r.json()), fetch("/data/gnl/mundo.json").then((r) => r.json())])
      .then(([f, m]) => { if (vivo) setDatos({ f, m }); });
    return () => { vivo = false; };
  }, []);

  const a = anio ?? datos?.f.anios.at(-1) ?? "";
  const arcos = useMemo(() => {
    if (!datos) return [];
    const term = new Map([...datos.f.terminales, OTROS, SIN_TERMINAL].map((t) => [t.k, t]));
    return datos.f.flujos.flatMap((x) => {
      const v = x.v[a], t = term.get(x.t), p = datos.f.paises[x.p];
      if (!v || !t || !p) return [];
      return [{ v, t, p, geo: { type: "LineString", coordinates: [[t.lon, t.lat], [p.lon, p.lat]] } as GeoPermissibleObjects }];
    });
  }, [datos, a]);
  const maxV = useMemo(() => Math.max(1, ...(datos?.f.flujos.flatMap((x) => Object.values(x.v)) ?? [1])), [datos]);
  const ranking = useMemo(() => {
    const por = new Map<string, number>();
    for (const x of arcos) por.set(x.p.nombre, (por.get(x.p.nombre) ?? 0) + x.v);
    return [...por].sort((p, q) => q[1] - p[1]);
  }, [arcos]);
  const porTerminal = useMemo(() => {
    const por = new Map<string, number>();
    for (const x of arcos) por.set(x.t.nombre, (por.get(x.t.nombre) ?? 0) + x.v);
    return [...por].sort((p, q) => q[1] - p[1]);
  }, [arcos]);
  const total = arcos.reduce((s, x) => s + x.v, 0);
  const destinosConPais = useMemo(() => new Set(arcos.map((x) => x.p)), [arcos]);

  // dibujo (y giro lento si se permite movimiento)
  useEffect(() => {
    const cv = lienzo.current;
    if (!cv || !datos) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const isoDestino = new Set(Object.entries(datos.f.paises).filter(([, p]) => destinosConPais.has(p)).map(([k]) => k));
    let raf = 0, ultimo = 0, visible = true;
    const proy = geoOrthographic().clipAngle(90);
    const camino = geoPath(proy, ctx);
    const grat = geoGraticule10();
    const dibujar = (ms: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = cv.clientWidth, H = cv.clientHeight;
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const r = Math.min(W, H) / 2 - 6;
      proy.translate([W / 2, H / 2]).scale(r).rotate([rot.current[0], rot.current[1]]);
      ctx.beginPath(); camino({ type: "Sphere" }); ctx.fillStyle = "#08101f"; ctx.fill();
      ctx.beginPath(); camino(grat); ctx.strokeStyle = "rgba(95,179,230,0.08)"; ctx.lineWidth = 0.6; ctx.stroke();
      for (const f of datos.m.features) {
        ctx.beginPath(); camino(f.geometry);
        ctx.fillStyle = f.properties.k === "USA" ? "#1b2d4d" : isoDestino.has(f.properties.k) ? "#23324f" : "#121c30"; ctx.fill();
        ctx.strokeStyle = "rgba(157,183,221,0.25)"; ctx.lineWidth = 0.5; ctx.stroke();
      }
      // arcos: base fija + trazo ilustrativo que avanza
      for (const x of arcos) {
        const w = 0.6 + 5 * Math.sqrt(x.v / maxV);
        ctx.beginPath(); camino(x.geo); ctx.strokeStyle = "rgba(240,138,75,0.45)"; ctx.lineWidth = w; ctx.setLineDash([]); ctx.stroke();
        if (animar) {
          ctx.beginPath(); camino(x.geo); ctx.strokeStyle = "rgba(255,226,190,0.9)"; ctx.lineWidth = Math.max(1, w * 0.6);
          ctx.setLineDash([6, 28]); ctx.lineDashOffset = -(ms / 40) % 34; ctx.stroke();
        }
      }
      ctx.setLineDash([]);
      for (const t of [...datos.f.terminales, OTROS]) {
        const p = proy([t.lon, t.lat]);
        if (!p) continue;
        ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, Math.PI * 2); ctx.fillStyle = "#f08a4b"; ctx.fill();
      }
      ctx.beginPath(); camino({ type: "Sphere" }); ctx.strokeStyle = "rgba(95,179,230,0.35)"; ctx.lineWidth = 1; ctx.stroke();
    };
    const cuadro = (ms: number) => {
      raf = requestAnimationFrame(cuadro);
      if (!visible || ms - ultimo < 40) return; // ~25 cuadros por segundo
      if (animar && !arrastre.current) rot.current = [rot.current[0] + ((ms - ultimo) / 1000) * 4, rot.current[1]];
      ultimo = ms;
      dibujar(ms);
    };
    if (animar) raf = requestAnimationFrame(cuadro); else dibujar(0);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(cv);
    // arrastrar para girar
    const abajo = (e: PointerEvent) => { arrastre.current = { x: e.clientX, y: e.clientY, r: [...rot.current] as [number, number] }; cv.setPointerCapture(e.pointerId); };
    const mover = (e: PointerEvent) => {
      const g = arrastre.current;
      if (!g) return;
      rot.current = [g.r[0] + (e.clientX - g.x) * 0.3, Math.max(-60, Math.min(60, g.r[1] - (e.clientY - g.y) * 0.3))];
      if (!animar) dibujar(0);
    };
    const arriba = () => { arrastre.current = null; };
    cv.addEventListener("pointerdown", abajo); cv.addEventListener("pointermove", mover);
    cv.addEventListener("pointerup", arriba); cv.addEventListener("pointercancel", arriba);
    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      cv.removeEventListener("pointerdown", abajo); cv.removeEventListener("pointermove", mover);
      cv.removeEventListener("pointerup", arriba); cv.removeEventListener("pointercancel", arriba);
    };
  }, [datos, arcos, maxV, animar, destinosConPais]);

  const bcf = (mmcf: number) => fmt(mmcf / 1000);
  return (
    <div className="grid gap-4 text-white lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <figure className="relative rounded-xl bg-[#070b16] p-3 ring-1 ring-white/10">
        <div aria-live="polite" className="pointer-events-none absolute left-5 top-4 z-10">
          <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">EXPORTACIONES DE GNL DE EE. UU.</p>
          <p className="cifra text-4xl font-semibold">{a}</p>
          {total > 0 && <p className="cifra text-sm text-[#e9dccf]"><b className="text-white">{bcf(total)}</b> Bcf a {ranking.length} países</p>}
        </div>
        <canvas ref={lienzo} className="mx-auto aspect-square w-full max-w-[min(100%,78vh)] cursor-grab touch-none active:cursor-grabbing"
          role="img" aria-label={`Globo con las exportaciones de gas natural licuado de EE. UU. en ${a}: arcos desde las terminales hacia ${ranking.length} países. El ranking está al costado.`} />
        {!datos && <p className="absolute inset-0 grid place-items-center text-sm text-[#9db7dd]">Cargando el globo…</p>}
        <figcaption className="mt-1 text-[11px] text-[#b9a999]">
          Arrastrá para girar. Grosor del arco proporcional al volumen del año. Cada arco termina en un punto de referencia del país, no en el
          puerto real. El trazo que avanza es una animación ilustrativa: no son barcos ni rutas reales.
        </figcaption>
      </figure>

      <div className="grid content-start gap-4">
        <div className="rounded-xl bg-[#070b16] p-4 ring-1 ring-white/10">
          <label className="grid gap-1 text-xs text-[#b9a999]">
            Año
            <input type="range" min={0} max={(datos?.f.anios.length ?? 1) - 1} value={Math.max(0, datos?.f.anios.indexOf(a) ?? 0)}
              className="w-full accent-[#f08a4b]" aria-valuetext={a} disabled={!datos}
              onChange={(e) => setAnio(datos?.f.anios[Number(e.target.value)] ?? null)} />
          </label>
          <div className="flex justify-between text-[11px] text-[#b9a999]"><span>{datos?.f.anios[0]}</span><span>{datos?.f.anios.at(-1)}</span></div>
        </div>
        <div className="rounded-xl bg-[#070b16] p-4 ring-1 ring-white/10">
          <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">PRINCIPALES DESTINOS · {a}</p>
          <p className="text-xs text-[#b9a999]">miles de millones de pies cúbicos (Bcf)</p>
          <ol className="mt-2 grid gap-1 text-xs">
            {ranking.slice(0, 10).map(([n, v]) => (
              <li key={n} className="grid grid-cols-[110px_1fr_56px] items-center gap-2">
                <span className="truncate text-[#e9dccf]">{n}</span>
                <span className="h-2 rounded-sm bg-[#f08a4b]" style={{ width: `${(v / (ranking[0]?.[1] || 1)) * 100}%` }} />
                <span className="cifra text-right">{bcf(v)}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-xl bg-[#070b16] p-4 ring-1 ring-white/10">
          <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">POR TERMINAL DE SALIDA · {a}</p>
          <ol className="mt-2 grid gap-1 text-xs">
            {porTerminal.map(([n, v]) => (
              <li key={n} className="flex justify-between gap-2"><span className="text-[#e9dccf]">{n}</span><span className="cifra">{bcf(v)} Bcf</span></li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
