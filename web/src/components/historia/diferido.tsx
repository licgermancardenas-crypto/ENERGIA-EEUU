"use client";

// Monta el lienzo de la historia recién cuando la sección está a un cuarto de pantalla de distancia, o si se
// pide el modo presentación desde el hero. Es lo único de la historia que se hidrata al abrir la portada.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import type { EtapaHistoria } from "@/lib/historia";

import type { CreditoImagen, Placeholder } from "./tipos";

const LienzoHistoria = dynamic(() => import("./lienzo").then((m) => m.LienzoHistoria), { ssr: false });

export function LienzoDiferido(props: { etapas: EtapaHistoria[]; creditos: Record<string, CreditoImagen>; placeholders: Record<string, Placeholder> }) {
  const marca = useRef<HTMLSpanElement>(null);
  const [cargar, setCargar] = useState(false);
  const [presentar, setPresentar] = useState(false);
  // /historia/?presentar (botón del hero): se carga el lienzo y arranca el modo presentación.
  // La pantalla completa la tiene que pedir un clic: si el navegador la niega, el recorrido sigue igual.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("presentar")) return;
    const t = setTimeout(() => { setPresentar(true); setCargar(true); }, 0);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (cargar) return;
    const seccion = marca.current?.closest("section");
    if (!seccion) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setCargar(true); }, { rootMargin: "25% 0px" });
    io.observe(seccion);
    // modo presentación pedido antes de bajar el lienzo: la pantalla completa se pide acá, dentro del clic
    const pedido = () => {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setPresentar(true); setCargar(true);
    };
    window.addEventListener("historia:presentar", pedido);
    return () => { io.disconnect(); window.removeEventListener("historia:presentar", pedido); };
  }, [cargar]);
  return (
    <>
      <span ref={marca} hidden />
      {cargar && <LienzoHistoria {...props} presentarAlCargar={presentar} />}
    </>
  );
}
