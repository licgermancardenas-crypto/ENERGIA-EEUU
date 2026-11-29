"use client";

// Lienzo fijo de "Del pozo al surtidor": fotos, mapa, cifra con contador, barra de progreso y modo
// presentación. Se baja recién cuando la sección está cerca (lo monta LienzoDiferido): los textos de
// las etapas son HTML del servidor y no se hidratan, así la portada carga sin este JavaScript.
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";

import { FLAGS } from "@/lib/flags";
import type { EtapaHistoria } from "@/lib/historia";

import { Conteo } from "../mapa-animado/conteo";
import { useModoMapa } from "../modo-mapa";
import type { CreditoImagen, Placeholder } from "./tipos";
// el mapa (y su CSS) se baja aparte
const MapaHistoria = dynamic(() => import("./mapa").then((m) => m.MapaHistoria), { ssr: false });

const pasos = () => [...document.querySelectorAll<HTMLElement>("#historia article[data-i]")];

export function LienzoHistoria({ etapas, creditos, placeholders, presentarAlCargar }:
  { etapas: EtapaHistoria[]; creditos: Record<string, CreditoImagen>; placeholders: Record<string, Placeholder>; presentarAlCargar: boolean }) {
  const modo = useModoMapa();
  const animar = !!modo && !modo.movimientoReducido;
  const [activa, setActiva] = useState(0);

  // etapa activa: la que cruza la mitad de la pantalla; se avisa a la barra de progreso
  useEffect(() => {
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) if (e.isIntersecting) setActiva(Number((e.target as HTMLElement).dataset.i));
    }, { rootMargin: "-45% 0px -45% 0px" });
    pasos().forEach((p) => io.observe(p));
    return () => io.disconnect();
  }, []);
  useEffect(() => { window.dispatchEvent(new CustomEvent("historia:activa", { detail: activa })); }, [activa]);

  const irA = useCallback((i: number) => {
    pasos()[i]?.scrollIntoView({ behavior: animar ? "smooth" : "auto", block: "center" });
  }, [animar]);

  // ---- B4: modo presentación (pantalla completa, sin botones ni cursor, recorrido automático)
  const [presentando, setPresentando] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [paso, setPaso] = useState(0);
  const presentar = useCallback(async () => {
    setPaso(0);
    setPausado(false);
    if (!document.fullscreenElement) {
      try { await document.documentElement.requestFullscreen?.(); } catch { /* sin pantalla completa: sigue igual */ }
    }
    document.documentElement.classList.add("presentando");
    setPresentando(true);
  }, []);
  const salir = useCallback(() => {
    document.documentElement.classList.remove("presentando");
    setPresentando(false);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }, []);
  useEffect(() => {
    const desdeHero = () => { void presentar(); };
    window.addEventListener("historia:presentar", desdeHero);
    // el pedido llegó antes de que se bajara este código: se atiende apenas termina de montarse
    const t = presentarAlCargar ? setTimeout(() => void presentar(), 0) : undefined;
    return () => { clearTimeout(t); window.removeEventListener("historia:presentar", desdeHero); };
  }, [presentar, presentarAlCargar]);
  useEffect(() => {
    if (!presentando) return;
    const alSalirPantalla = () => { if (!document.fullscreenElement) salir(); };
    const teclas = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") salir();
      else if (ev.key === " " || ev.key === "k") { ev.preventDefault(); setPausado((x) => !x); }
      else if (ev.key === "ArrowRight") setPaso((x) => Math.min(etapas.length - 1, x + 1));
      else if (ev.key === "ArrowLeft") setPaso((x) => Math.max(0, x - 1));
    };
    document.addEventListener("fullscreenchange", alSalirPantalla);
    window.addEventListener("keydown", teclas);
    return () => { document.removeEventListener("fullscreenchange", alSalirPantalla); window.removeEventListener("keydown", teclas); };
  }, [presentando, salir, etapas.length]);
  useEffect(() => { if (presentando) irA(paso); }, [presentando, paso, irA]);
  useEffect(() => {
    if (!presentando || pausado || paso >= etapas.length - 1) return;
    const t = setTimeout(() => setPaso((x) => x + 1), 5000);
    return () => clearTimeout(t);
  }, [presentando, pausado, paso, etapas.length]);

  const e = etapas[activa];
  return (
    <>
      {etapas.map((et, i) => (
        // solo la foto activa, la anterior (para el fundido) y la siguiente (precarga)
        Math.abs(i - activa) <= 1 && (
          <Foto key={et.id} clave={et.imagen.clave} alt={et.imagen.alt} visible={i === activa}
            animar={animar} ph={placeholders[et.imagen.clave]} posicion={et.imagen.posicion} />
        )
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-[#05080f] via-[#05080f]/55 to-[#05080f]/35" aria-hidden />
      {/* etapas sin capas (el surtidor): el mapa se oculta para no tapar la foto; sigue montado para no recrearlo al volver */}
      <div aria-hidden={!e.mapa.capas.length} className={`absolute bottom-[7%] right-4 h-[40%] w-[58%] overflow-hidden rounded-xl border border-white/20 shadow-2xl transition-opacity duration-500 max-lg:bottom-3 max-lg:right-3 max-lg:h-[48%] max-lg:w-[46%] ${e.mapa.capas.length ? "opacity-100" : "invisible opacity-0"}`}>
        <MapaHistoria etapa={e} animar={animar} />
      </div>
      <div className="absolute left-5 top-5 max-w-[60%] lg:left-8 lg:top-10" aria-live="polite">
        <p className="text-[11px] font-semibold tracking-wide text-[#f08a4b]">ETAPA {e.numero} DE {etapas.length}</p>
        <p className="text-2xl font-semibold lg:text-4xl">{e.titulo}</p>
        {e.dato && (
          <div className="mt-2 lg:mt-4">
            <p className="cifra text-3xl font-semibold lg:text-6xl">
              <Conteo key={`${e.id}-${activa}`} valor={e.dato.valor} decimales={e.dato.decimales} animar={animar} prefijo={e.dato.prefijo} />
            </p>
            <p className="text-xs text-[#e9dccf] lg:text-sm">{e.dato.unidad} · {e.dato.fecha}</p>
            <p className="text-[10px] text-[#b9a999] lg:text-xs">Fuente: {e.dato.fuente}</p>
          </div>
        )}
      </div>
      {creditos[e.imagen.clave] && (
        <p className="absolute bottom-1 left-2 max-w-[50%] text-[9px] text-white/70 lg:text-[10px]">
          Imagen ilustrativa · {creditos[e.imagen.clave].autor} · {creditos[e.imagen.clave].licencia} (Wikimedia Commons)
        </p>
      )}
      {presentando && pausado && (
        <p className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full bg-black/80 px-4 py-1.5 text-xs" role="status">
          En pausa · Espacio para seguir · Esc para salir
        </p>
      )}
      {FLAGS.modoPresentacion && (
        <button type="button" onClick={() => void presentar()} data-ocultar-en-presentacion
          className="fixed right-36 top-3 z-30 rounded-full bg-[#05080f]/85 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/30 hover:ring-white max-sm:hidden">
          Modo presentación
        </button>
      )}
    </>
  );
}

// escritorio: lienzo de 58vw × 100vh; celular: 100vw × 45vh. Con fotos 4:3 a 3:2, cubrir el alto pide ~1,5 × alto.
const TAMANOS = "(min-width: 1024px) max(58vw, 150vh), max(100vw, 68vh)";

function Foto({ clave, alt, visible, animar, ph, posicion }:
  { clave: string; alt: string; visible: boolean; animar: boolean; ph?: Placeholder; posicion?: string }) {
  const anchos = ph?.anchos ?? [960, 1600, 2560];
  const set = (fmt: string) => anchos.map((w) => `/historia/${clave}-${w}.${fmt} ${w}w`).join(", ");
  return (
    <picture>
      {/* el lienzo es casi vertical y la foto lo cubre (object-cover): el ancho pintado depende también del alto */}
      <source type="image/avif" srcSet={set("avif")} sizes={TAMANOS} />
      <source type="image/webp" srcSet={set("webp")} sizes={TAMANOS} />
      {/* export estático: next/image no optimiza; las variantes AVIF/WebP ya están generadas */}
      <img src={`/historia/${clave}-${anchos[0]}.webp`} alt={alt} loading="lazy" decoding="async"
        style={{ backgroundImage: ph ? `url(${ph.blur})` : undefined, backgroundSize: "cover", objectPosition: posicion, backgroundPosition: posicion }}
        className={`absolute inset-0 h-full w-full object-cover ${animar ? "transition-opacity duration-700" : ""} ${visible ? "opacity-100" : "opacity-0"}`} />
    </picture>
  );
}
