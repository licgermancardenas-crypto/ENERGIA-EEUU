import { readFileSync } from "node:fs";
import path from "node:path";

import Link from "next/link";

import { HeroMapa } from "@/components/hero-mapa";
import { type CreditoImagen, Historia, type Placeholder } from "@/components/historia";
import { BotonPresentacion } from "@/components/historia/boton-presentacion";
import { TendenciaHudDiferida } from "@/components/portada-diferida";
import { Icono } from "@/components/marco";
import { etapasHistoria } from "@/lib/historia";
import { pctTexto, semana } from "@/lib/semana";
import { cargarDatos } from "@/lib/datos";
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

export default function Portada() {
  const d = cargarDatos();
  const i = indicadores(d);
  const estado = estadoDatos(i);
  const mov = semana(d);
  const v = (x: number | null, dec = 0) => (x == null ? "—" : num(x, dec));
  // los mismos 4 KPIs de siempre, ahora con fecha del dato y fuente
  const kpis = [
    { etiqueta: "WTI · US$/barril", valor: v(i.wti, 2), nota: `EIA · ${dia(d.ultimo.RWTC_D?.fecha)}` },
    { etiqueta: "Henry Hub · US$/MMBtu", valor: v(i.hh, 2), nota: `EIA · ${dia(d.ultimo.RNGWHHD_D?.fecha)}` },
    { etiqueta: "Crudo comercial · miles bbl", valor: v(i.crudo), nota: `EIA · semana al ${dia(d.ultimo.WCESTUS1_W?.fecha)}` },
    { etiqueta: "Gas almacenado · Bcf", valor: v(i.gas), nota: `EIA · semana al ${dia(d.ultimo.NW2_EPG0_SWO_R48_BCF_W?.fecha)}` },
  ];
  const pub = (f: string) => JSON.parse(readFileSync(path.join(process.cwd(), "public/historia", f), "utf-8"));
  const creditos = pub("creditos.json") as Record<string, CreditoImagen>;
  const placeholders = pub("placeholders.json") as Record<string, Placeholder>;
  return (
    <>
    <section aria-labelledby="portada-titulo" className="relative min-h-screen overflow-hidden bg-[#05070f] text-white">
      {/* EE. UU. de noche: luces NASA GIBS + red de la EIA + pulsos ilustrativos (components/hero-mapa) */}
      <HeroMapa />
      {/* velo solo detrás del texto: lateral en escritorio, desde abajo en celular */}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#03060d]/90 via-[#03060d]/55 to-transparent max-md:bg-gradient-to-t max-md:from-[#03060d]/95 max-md:via-[#03060d]/70 max-md:to-[#03060d]/10 md:w-[68%]" />
      <div className="relative mx-auto flex min-h-screen max-w-[1280px] flex-col justify-between gap-6 px-6 py-8 max-md:justify-end lg:px-12">
        <div className="max-w-[560px] max-md:mt-[38vh]">
          <p className="text-xs font-semibold tracking-wide text-cian">PULSO ENERGÉTICO DE EE. UU.</p>
          <h1 id="portada-titulo" className="mt-2 text-4xl font-semibold leading-tight sm:text-5xl">El pulso del petróleo<br />y el gas natural</h1>
          <p className="mt-3 text-sm text-[#d5deec]">Datos oficiales de la EIA · se actualizan a diario · Autor: Germán Cárdenas</p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {kpis.map((k) => <Hud key={k.etiqueta} {...k} />)}
          </div>
          <p className={`mt-3 inline-block rounded-full bg-[#03060d]/70 px-3 py-1 text-xs ring-1 ring-white/20 ${estado.ok ? "text-[#8fd3a8]" : "text-[#f0a347]"}`}>
            ● {estado.texto}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/resumen/"
              className="rounded-xl bg-gas px-8 py-3 text-base font-semibold text-white ring-1 ring-cian transition-colors hover:bg-[#2f7ddb] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              Entrar al tablero →
            </Link>
            <BotonPresentacion />
          </div>
        </div>
        <p className="text-[11px] text-[#c9d4e5]">
          <span className="mr-3 inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-0.5 w-4 bg-[#4696eb]" />Red de gasoductos (EIA/HIFLD)</span>
          <span className="mr-3 inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-0.5 w-4 bg-[#f08a4b]" />Oleoductos de crudo (EIA)</span>
          <span className="mr-3 inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full bg-[#f08a4b] ring-1 ring-white" />Henry Hub</span>
          <span className="mr-3">Pulsos: animación ilustrativa, no flujo medido</span>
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
    <Historia etapas={etapasHistoria()} creditos={creditos} placeholders={placeholders} />
    <footer className="bg-[#05080f] px-6 pb-8 text-[11px] text-[#9db7dd]">
      <div className="mx-auto max-w-[1280px]">
        <p className="font-semibold text-[#c9d4e5]">Portada</p>
        <p className="mt-1">
          Datos: EIA (API v2 y capas geoespaciales vía HIFLD/DHS; copias públicas) · U.S. Census · La EIA no garantiza la exactitud de estos datos ·
          Luces nocturnas: VIIRS Black Marble 2016. Agradecemos el uso de imágenes de los servicios de la NASA Global Imagery Browse Services
          (GIBS), parte del Earth Science Data and Information System (ESDIS) · Mapa base de la portada armado con scripts/preparar_hero_luces.py.
        </p>
        <p className="mt-3 font-semibold text-[#c9d4e5]">Imágenes ilustrativas de «Del pozo al surtidor» (Wikimedia Commons)</p>
        <ul className="mt-1 grid gap-0.5">
          {Object.entries(creditos).map(([k, c]) => (
            <li key={k}>
              <a className="underline underline-offset-2 hover:text-white" href={c.pagina}>{c.titulo}</a> · {c.autor} ·{" "}
              {c.licencia_url ? <a className="underline underline-offset-2 hover:text-white" href={c.licencia_url}>{c.licencia}</a> : c.licencia}
            </li>
          ))}
        </ul>
        <p className="mt-1">Detalle completo en IMAGE_CREDITS.md del repositorio. Ninguna imagen fue generada por IA.</p>
      </div>
    </footer>
    </>
  );
}
