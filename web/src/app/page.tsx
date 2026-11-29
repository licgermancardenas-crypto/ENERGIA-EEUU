import { readFileSync } from "node:fs";
import path from "node:path";

import Link from "next/link";
import { preload } from "react-dom";

import { HeroMapa, type Latido } from "@/components/hero-mapa";
import { BotonPresentacion } from "@/components/historia/boton-presentacion";
import { TendenciaHudDiferida } from "@/components/portada-diferida";
import { Icono } from "@/components/marco";
import { etapasHistoria } from "@/lib/historia";
import { pctTexto, semana } from "@/lib/semana";
import { cargarDatos, cargarGeo } from "@/lib/datos";
import { num } from "@/lib/formato";
import { estadoDatos, indicadores } from "@/lib/indicadores";

function Hud({ etiqueta, valor, nota }: { etiqueta: string; valor: string; nota: string }) {
  return (
    <div className="hud px-4 py-3">
      <p className="text-[11px] font-semibold tracking-wide text-cian">{etiqueta.toUpperCase()}</p>
      <p className="cifra mt-1 text-3xl font-semibold text-white">{valor}</p>
      <p className="mt-0.5 text-[11px] text-[#b8c6dc]">{nota}</p>
    </div>
  );
}
const dia = (iso?: string) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "sin fecha");

const HERO_AVIF = [800, 1600, 2400].map((w) => `/hero/compuesto-${w}.avif ${w}w`).join(", ");

export default function Portada() {
  // la imagen del hero se pide desde el <head>: llega antes que si el navegador la descubre al leer el cuerpo
  preload("/hero/compuesto-1600.avif", { as: "image", type: "image/avif", imageSrcSet: HERO_AVIF, imageSizes: "100vw", fetchPriority: "high" });
  const hero = JSON.parse(readFileSync(path.join(process.cwd(), "public/hero/meta.json"), "utf-8")) as
    { blur?: string; recuadro: [number, number, number, number]; zoom: number; ancho: number; alto: number };
  const d = cargarDatos();
  const i = indicadores(d);
  const estado = estadoDatos(i);
  const mov = semana(d);
  // Latido del Henry Hub: último precio diario contra el promedio de los 365 días anteriores (serie RNGWHHD).
  // Cerca del promedio late lento (2,4 s); cuanto más se aleja, más rápido, hasta 0,8 s con un desvío de 50 % o más.
  const hhSerie = d.hechos.RNGWHHD_D;
  const hhUlt = hhSerie.at(-1);
  const desde = hhUlt ? new Date(new Date(hhUlt[0]).getTime() - 365 * 864e5).toISOString().slice(0, 10) : "";
  const hhAnio = hhSerie.filter(([f]) => f > desde);
  const hhProm = hhAnio.reduce((s, [, v]) => s + v, 0) / Math.max(1, hhAnio.length);
  const hhDesvio = hhUlt && hhProm ? hhUlt[1] / hhProm - 1 : 0;
  const hubHH = cargarGeo().puntos.hubs.find((h) => h.nombre === "Henry Hub");
  const latido: Latido | undefined = hhUlt && hubHH ? {
    periodo: 2.4 - (Math.min(Math.abs(hhDesvio), 0.5) / 0.5) * 1.6, hh: [hubHH.lon, hubHH.lat],
    base: { recuadro: hero.recuadro, zoom: hero.zoom, ancho: hero.ancho, alto: hero.alto },
  } : undefined;
  const v = (x: number | null, dec = 0) => (x == null ? "—" : num(x, dec));
  // los mismos 4 KPIs de siempre, ahora con fecha del dato y fuente
  const kpis = [
    { etiqueta: "WTI · US$/barril", valor: v(i.wti, 2), nota: `EIA · ${dia(d.ultimo.RWTC_D?.fecha)}` },
    { etiqueta: "Henry Hub · US$/MMBtu", valor: v(i.hh, 2), nota: `EIA · ${dia(d.ultimo.RNGWHHD_D?.fecha)}` },
    { etiqueta: "Crudo comercial · miles bbl", valor: v(i.crudo), nota: `EIA · semana al ${dia(d.ultimo.WCESTUS1_W?.fecha)}` },
    { etiqueta: "Gas almacenado · Bcf", valor: v(i.gas), nota: `EIA · semana al ${dia(d.ultimo.NW2_EPG0_SWO_R48_BCF_W?.fecha)}` },
  ];
  const etapas = etapasHistoria();
  return (
    <>
    <section aria-labelledby="portada-titulo" className="relative min-h-screen overflow-hidden bg-[#05070f] text-white">
      {/* EE. UU. de noche: luces NASA GIBS + red de la EIA + pulsos ilustrativos (components/hero-mapa) */}
      <HeroMapa blur={hero.blur} latido={latido} />
      {/* velo solo detrás del texto: lateral en escritorio, desde abajo en celular */}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#03060d]/90 via-[#03060d]/55 to-transparent max-md:bg-gradient-to-t max-md:from-[#03060d]/95 max-md:via-[#03060d]/70 max-md:to-[#03060d]/10 md:w-[68%]" />
      <div className="relative mx-auto flex min-h-screen max-w-[1280px] flex-col justify-between gap-6 px-6 py-8 max-md:justify-end lg:px-12">
        <div className="max-w-[560px] max-md:mt-[38vh]">
          <p className="text-xs font-semibold tracking-wide text-cian">PULSO ENERGÉTICO DE EE. UU.</p>
          <h1 id="portada-titulo" className="mt-2 text-4xl font-semibold leading-tight sm:text-5xl">El pulso del petróleo<br />y el gas natural</h1>
          <p className="mt-3 text-sm text-[#d5deec]">Datos oficiales de la EIA · se actualizan a diario · Autor: Germán Cárdenas</p>
          {/* acción principal arriba: visible sin scroll en 1280×551, 1440×900 y 390×844 */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href="/resumen/"
              className="rounded-xl bg-gas px-8 py-3 text-base font-semibold text-white ring-1 ring-cian transition-colors hover:bg-[#2f7ddb] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              Entrar al tablero →
            </Link>
            <BotonPresentacion />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {kpis.map((k) => <Hud key={k.etiqueta} {...k} />)}
          </div>
          <p className={`mt-3 inline-block rounded-full bg-[#03060d]/70 px-3 py-1 text-xs ring-1 ring-white/20 ${estado.ok ? "text-[#8fd3a8]" : "text-[#f0a347]"}`}>
            ● {estado.texto}
          </p>
        </div>
        {/* leyenda sobre fondo oscuro semitransparente: legible aunque caiga sobre zonas con mucha luz */}
        <p className="flex max-w-[780px] flex-wrap items-center gap-x-4 gap-y-1 self-start rounded-lg bg-[#03060d]/85 px-3 py-2 text-[11px] text-[#dbe4f0] ring-1 ring-white/10 backdrop-blur-sm">
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-0.5 w-4 bg-[#4696eb]" />Red de gasoductos (EIA/HIFLD)</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-0.5 w-4 bg-[#f08a4b]" />Oleoductos de crudo (EIA)</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full bg-[#f08a4b] ring-1 ring-white" />Henry Hub</span>
          <span>Pulsos: animación ilustrativa, no flujo medido</span>
          {hhUlt && (
            <span>El latido del Henry Hub refleja su variación contra el promedio de 12 meses: hoy {hhDesvio > 0 ? "+" : hhDesvio < 0 ? "−" : "±"}{num(Math.abs(hhDesvio) * 100, 1)} % (US$ {num(hhUlt[1], 2)} frente a US$ {num(hhProm, 2)})</span>
          )}
          <span>Luces nocturnas: NASA GIBS, VIIRS Black Marble 2016</span>
        </p>
      </div>
    </section>

    <section aria-labelledby="semana-titulo" className="bg-[#05080f] px-6 pt-10 text-white lg:px-12">
      <div className="mx-auto max-w-[1280px]">
        <h2 id="semana-titulo" className="text-[11px] font-semibold tracking-wide text-cian">LA SEMANA EN 30 SEGUNDOS</h2>
        <p className="text-xs text-[#9db7dd]">Los tres datos semanales que más cambiaron frente a la semana anterior</p>
        <ol className="mt-3 grid gap-3 md:grid-cols-3">
          {mov.map((x) => (
            <li key={x.clave} className="hud p-4">
              <p className="flex items-center justify-between text-[11px] font-semibold tracking-wide text-cian">
                {x.nombre.toUpperCase()}
                <Icono nombre={x.sube ? "flecha-sube" : "flecha-baja"} color={x.sube ? "#8fd3a8" : "#f0a347"} tam={16} titulo={x.sube ? "subió" : "bajó"} />
              </p>
              <p className={`cifra mt-1 text-3xl font-semibold ${x.sube ? "text-[#8fd3a8]" : "text-[#f0a347]"}`}>{pctTexto(x.pct)}</p>
              <p className="mt-1 text-sm text-white">{x.valor}</p>
              <p className="text-xs text-[#b8c6dc]">{x.cambio} en la semana al {x.fecha} · EIA</p>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[11px] text-[#9db7dd]">Se ordenan por la variación porcentual semanal. Solo informamos el cambio: no atribuimos causas.</p>
      </div>
    </section>

    <section aria-labelledby="wti-titulo" className="bg-[#05080f] px-6 pt-10 text-white lg:px-12">
      <div className="mx-auto max-w-[1280px]">
        <div className="hud p-4">
          <p id="wti-titulo" className="text-[11px] font-semibold tracking-wide text-cian">WTI · ÚLTIMOS 12 MESES</p>
          <p className="text-xs text-[#9db7dd]">US$ por barril · EIA (RWTC), dato diario</p>
          <TendenciaHudDiferida datos={d.hechos.RWTC_D.slice(-300)} />
        </div>
      </div>
    </section>
    <section aria-labelledby="historia-acceso" className="bg-[#05080f] px-6 py-10 text-white lg:px-12">
      <Link href="/historia/" className="group mx-auto block max-w-[1280px] rounded-xl bg-gradient-to-r from-[#1a120c] to-[#0b1f3a] p-6 ring-1 ring-[#f08a4b]/50 transition hover:ring-[#f08a4b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
        <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">HISTORIA · 5 ETAPAS</p>
        <h2 id="historia-acceso" className="mt-1 text-3xl font-semibold">Del pozo al surtidor →</h2>
        <p className="mt-2 max-w-2xl text-sm text-[#e9dccf]">El recorrido del petróleo en EE. UU., etapa por etapa, con fotos, mapa y el último dato de cada una.</p>
        <ol className="mt-4 flex flex-wrap gap-2 text-xs">
          {etapas.map((e) => (
            <li key={e.id} className="rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/15 group-hover:ring-white/30">{e.numero} · {e.titulo}</li>
          ))}
        </ol>
      </Link>
    </section>
    <footer className="bg-[#05080f] px-6 pb-8 text-[11px] text-[#9db7dd]">
      <div className="mx-auto max-w-[1280px]">
        <p className="font-semibold text-[#c9d4e5]">Portada</p>
        <p className="mt-1">
          Datos: EIA (API v2 y capas geoespaciales vía HIFLD/DHS; copias públicas) · U.S. Census · La EIA no garantiza la exactitud de estos datos ·
          Luces nocturnas: VIIRS Black Marble 2016. Agradecemos el uso de imágenes de los servicios de la NASA Global Imagery Browse Services
          (GIBS), parte del Earth Science Data and Information System (ESDIS) · Mapa base de la portada armado con scripts/preparar_hero_luces.py.
        </p>
      </div>
    </footer>
    </>
  );
}
