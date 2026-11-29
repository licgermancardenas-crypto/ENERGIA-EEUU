"use client";

// Hero de la portada: EE. UU. de noche. Base = imagen estática (luces VIIRS Black Marble 2016 de la
// NASA con la red de gasoductos y oleoductos de la EIA y el Henry Hub ya dibujados; ver
// scripts/preparar_hero_luces.py). Encima, en escritorio y sin movimiento reducido, un canvas 2D
// dibuja los pulsos ILUSTRATIVOS que salen del Henry Hub y el halo del hub. Es decorativo (aria-hidden):
// la leyenda de la portada dice qué es cada cosa.
// Sin WebGL ni librerías de mapas: el canvas se carga después del primer pintado y pesa unos KB.
import { useEffect, useRef } from "react";

import { FLAGS } from "@/lib/flags";

type Trayecto = number[][]; // [lon, lat, km desde el Henry Hub]
interface DatosHero {
  base: { recuadro: [number, number, number, number]; zoom: number; ancho: number; alto: number };
  pulsos: { max_km: number; trayectos: Trayecto[] };
  hh: [number, number] | null;
}

const ANCHOS = [800, 1600, 2400];
const PARALLAX_MAX = 20;

function mercator(lon: number, lat: number, z: number): [number, number] {
  const n = 256 * 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
}

export function HeroMapa({ blur }: { blur?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);

  // B3: parallax suave (máx. 20 px), solo escritorio y sin movimiento reducido
  useEffect(() => {
    const el = caja.current;
    if (!el || !FLAGS.parallax) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.innerWidth < 768) return;
    let raf = 0;
    const mover = () => { raf = 0; el.style.transform = `translate3d(0, ${Math.min(PARALLAX_MAX, window.scrollY * 0.05).toFixed(1)}px, 0)`; };
    const alScroll = () => { if (!raf) raf = requestAnimationFrame(mover); };
    window.addEventListener("scroll", alScroll, { passive: true });
    return () => { window.removeEventListener("scroll", alScroll); cancelAnimationFrame(raf); };
  }, []);

  // pulsos: después del primer pintado, solo en escritorio y con movimiento permitido
  useEffect(() => {
    const cv = lienzo.current;
    if (!cv) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.innerWidth < 768) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return; // sin canvas: queda la imagen estática
    let vivo = true, raf = 0, visible = true, datos: DatosHero | null = null;
    let pts = new Float32Array(0), km = new Float32Array(0), cortes: number[] = [], hh: [number, number] | null = null;

    const proyectar = () => {
      if (!datos) return;
      const dpr = 1; // pulsos difusos: a 1× no se nota y pintar cuesta 2 a 4 veces menos
      const W = cv.clientWidth, H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // mismo encuadre que la imagen (object-fit: cover centrado)
      const { recuadro: [o, s, e, n], zoom, ancho, alto } = datos.base;
      const [x0, y0] = mercator(o, n, zoom);
      const k = Math.max(W / ancho, H / alto), ox = (W - ancho * k) / 2, oy = (H - alto * k) / 2;
      const a = (lon: number, lat: number): [number, number] => { const [x, y] = mercator(lon, lat, zoom); return [(x - x0) * k + ox, (y - y0) * k + oy]; };
      void s; void e;
      const total = datos.pulsos.trayectos.reduce((t, tr) => t + tr.length, 0);
      pts = new Float32Array(total * 2); km = new Float32Array(total); cortes = [];
      let i = 0;
      for (const tr of datos.pulsos.trayectos) {
        cortes.push(i);
        for (const p of tr) { const [x, y] = a(p[0], p[1]); pts[2 * i] = x; pts[2 * i + 1] = y; km[i] = p[2]; i++; }
      }
      cortes.push(i);
      hh = datos.hh ? a(datos.hh[0], datos.hh[1]) : null;
    };

    const ESTELA = 420, VEL = 520; // km "de animación" por segundo: ilustrativo, no es velocidad del gas
    let ultimo = 0;
    const cuadro = (ms: number) => {
      raf = requestAnimationFrame(cuadro);
      if (!datos || !visible || ms - ultimo < 33) return; // ~30 cuadros por segundo alcanzan
      ultimo = ms;
      const W = cv.clientWidth, H = cv.clientHeight;
      ctx.clearRect(0, 0, W, H);
      const periodo = datos.pulsos.max_km + ESTELA;
      ctx.globalCompositeOperation = "source-over";
      ctx.lineCap = "round";
      ctx.lineWidth = 1.8;
      // los tramos se agrupan en NIVELES de opacidad: un stroke por nivel en vez de uno por tramo
      const NIVELES = 8;
      const grupos = Array.from({ length: NIVELES }, () => new Path2D());
      for (const fase of [0, 0.5]) {
        const actual = ((ms / 1000) * VEL + fase * periodo) % periodo;
        for (let c = 0; c < cortes.length - 1; c++) {
          for (let j = cortes[c] + 1; j < cortes[c + 1]; j++) {
            const k1 = km[j];
            if (k1 > actual || k1 < actual - ESTELA) continue;
            const g = grupos[Math.min(NIVELES - 1, Math.floor((1 - (actual - k1) / ESTELA) * NIVELES))];
            g.moveTo(pts[2 * j - 2], pts[2 * j - 1]); g.lineTo(pts[2 * j], pts[2 * j + 1]);
          }
        }
      }
      grupos.forEach((g, n) => { ctx.strokeStyle = `rgba(180,225,255,${(((n + 1) / NIVELES) * 0.85).toFixed(2)})`; ctx.stroke(g); });
      // halo pulsante del Henry Hub
      if (hh) {
        const f = ((ms / 1000) % 2.2) / 2.2;
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = `rgba(240,138,75,${(0.8 * (1 - f)).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(hh[0], hh[1], 8 + 34 * f, 0, Math.PI * 2); ctx.stroke();
      }
    };

    const arrancar = async () => {
      try {
        const r = await fetch("/data/hero.json");
        if (!r.ok || !vivo) return;
        datos = await r.json();
        proyectar();
        cv.style.opacity = "1";
        raf = requestAnimationFrame(cuadro);
      } catch { /* sin pulsos: queda la imagen estática */ }
    };
    // después del primer pintado y cuando el navegador está libre
    const idle = (cb: () => void) => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(cb, { timeout: 2500 });
      else setTimeout(cb, 1200);
    };
    // 1,5 s después de que la página queda libre: los pulsos son un detalle, no compiten con la carga
    const alCargar = () => idle(() => { setTimeout(() => void arrancar(), 1500); });
    if (document.readyState === "complete") alCargar(); else window.addEventListener("load", alCargar, { once: true });

    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
    io.observe(cv);
    const alVisibilidad = () => { visible = document.visibilityState === "visible"; };
    document.addEventListener("visibilitychange", alVisibilidad);
    const ro = new ResizeObserver(() => proyectar());
    ro.observe(cv);
    return () => {
      vivo = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      window.removeEventListener("load", alCargar);
      document.removeEventListener("visibilitychange", alVisibilidad);
    };
  }, []);

  const set = (fmt: string, anchos = ANCHOS) => anchos.map((w) => `/hero/compuesto-${w}.${fmt} ${w}w`).join(", ");
  return (
    // mientras llega la imagen: la misma imagen en miniatura (≈1 KB, va en el HTML) y desenfocada por el
    // escalado, con el mismo encuadre que object-cover: nunca hay pantalla negra ni salto al cambiar
    <div ref={caja} aria-hidden className={`absolute bg-[#05070f] bg-cover bg-center ${FLAGS.parallax ? "inset-x-0 -bottom-5 -top-5 will-change-transform" : "inset-0"}`}
      style={blur ? { backgroundImage: `url(${blur})` } : undefined}>
      <picture>
        <source type="image/avif" media="(max-width: 767px)" srcSet={set("avif", [800, 1600])} sizes="100vw" />
        <source type="image/webp" media="(max-width: 767px)" srcSet={set("webp", [800, 1600])} sizes="100vw" />
        <source type="image/avif" srcSet={set("avif")} sizes="100vw" />
        <source type="image/webp" srcSet={set("webp")} sizes="100vw" />
        {/* export estático: next/image no optimiza; las variantes AVIF/WebP ya están generadas */}
        <img src="/hero/compuesto-1600.webp" alt="" fetchPriority="high" decoding="async"
          className="absolute inset-0 h-full w-full object-cover" />
      </picture>
      <canvas ref={lienzo} className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-1000 max-md:hidden" />
    </div>
  );
}
