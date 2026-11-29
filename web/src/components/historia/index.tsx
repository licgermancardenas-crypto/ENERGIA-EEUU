// Scrollytelling "Del pozo al surtidor" (portada). Scroll normal del navegador: cada etapa es un
// bloque de texto (HTML del servidor, sin JavaScript); el lienzo fijo (fotos, mapa, cifra) lo monta
// LienzoDiferido recién cuando la sección está cerca, y la barra de progreso es una isla chica.
import Link from "next/link";

import type { EtapaHistoria } from "@/lib/historia";

import { LienzoDiferido } from "./diferido";
import { ProgresoHistoria } from "./progreso";
import type { CreditoImagen, Placeholder } from "./tipos";

export type { CreditoImagen, Placeholder } from "./tipos";

export function Historia({ etapas, creditos, placeholders }:
  { etapas: EtapaHistoria[]; creditos: Record<string, CreditoImagen>; placeholders: Record<string, Placeholder> }) {
  return (
    <section id="historia" aria-labelledby="historia-titulo" className="relative bg-[#05080f] text-white">
      <h2 id="historia-titulo" className="sr-only">Del pozo al surtidor</h2>

      <div className="relative mx-auto grid max-w-[1280px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        {/* lienzo fijo: arriba en celular (45 % del alto), a la derecha en escritorio */}
        <div className="sticky top-0 z-10 h-[45vh] lg:order-2 lg:h-screen">
          <div className="relative h-full overflow-hidden">
            <LienzoDiferido etapas={etapas} creditos={creditos} placeholders={placeholders} />
          </div>
        </div>

        {/* columna de texto: scroll normal */}
        <div className="relative z-0 px-5 lg:order-1 lg:pl-16 lg:pr-10">
          {etapas.map((et, i) => (
            <article key={et.id} data-i={i}
              className="flex min-h-[70vh] flex-col justify-center py-16 max-lg:min-h-screen max-lg:pt-[48vh] lg:min-h-screen" aria-label={`Etapa ${et.numero}: ${et.titulo}`}>
              <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">{et.numero} · {et.titulo.toUpperCase()}</p>
              <p className="mt-3 text-lg leading-relaxed text-[#f3e9df] lg:text-xl">{et.texto}</p>
              {et.extra.map((x) => <p key={x} className="mt-3 text-sm text-[#d8c7b6]">{x}</p>)}
              {!et.dato && <p className="mt-3 text-sm text-[#b9a999]">Esta etapa no tiene una cifra publicada que podamos mostrar.</p>}
              {et.nota && <p className="mt-3 text-xs text-[#b9a999]">{et.nota}</p>}
            </article>
          ))}
          <div className="pb-24 text-sm text-[#d8c7b6]">
            <Link href="/resumen/" className="inline-block rounded-lg bg-[#1f6fd1] px-5 py-2.5 font-semibold text-white ring-1 ring-[#5fb3e6] hover:bg-[#2f7ddb]">
              Ir al tablero →
            </Link>
          </div>
        </div>
      </div>

      {/* barra de progreso lateral (teclado: Tab + Enter) */}
      <ProgresoHistoria etapas={etapas.map(({ id, numero, titulo }) => ({ id, numero, titulo }))} />
      <Link href="/resumen/" data-ocultar-en-presentacion className="fixed right-3 top-3 z-30 rounded-full bg-[#05080f]/85 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/30 hover:ring-white">
        Saltar al tablero
      </Link>
    </section>
  );
}
