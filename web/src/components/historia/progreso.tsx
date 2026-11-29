"use client";

// Barra de progreso de la historia (5 botones). Es chica y se hidrata al abrir la portada; la etapa
// activa la avisa el lienzo con el evento "historia:activa".
import { useEffect, useState } from "react";

export function ProgresoHistoria({ etapas }: { etapas: { id: string; numero: number; titulo: string }[] }) {
  const [activa, setActiva] = useState(0);
  useEffect(() => {
    const alCambiar = (e: Event) => setActiva((e as CustomEvent<number>).detail);
    window.addEventListener("historia:activa", alCambiar);
    return () => window.removeEventListener("historia:activa", alCambiar);
  }, []);
  const irA = (i: number) => {
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelectorAll<HTMLElement>("#historia article[data-i]")[i]?.scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: "center" });
  };
  return (
    <nav aria-label="Etapas de la historia" className="pointer-events-none sticky bottom-0 z-20 flex justify-center pb-3 lg:fixed lg:bottom-auto lg:left-3 lg:top-1/2 lg:block lg:-translate-y-1/2 lg:pb-0">
      <ol className="pointer-events-auto flex gap-2 rounded-full bg-[#05080f]/80 px-3 py-2 lg:flex-col lg:px-2 lg:py-3">
        {etapas.map((et, i) => (
          <li key={et.id}>
            <button type="button" onClick={() => irA(i)} aria-current={i === activa ? "step" : undefined}
              aria-label={`Ir a la etapa ${et.numero}: ${et.titulo}`}
              className={`block h-3 w-3 rounded-full border-2 transition-colors ${i === activa ? "border-[#f08a4b] bg-[#f08a4b]" : "border-white/60 bg-transparent hover:border-white"}`} />
          </li>
        ))}
      </ol>
    </nav>
  );
}
