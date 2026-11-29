"use client";

// Gráfico del WTI de la portada: Recharts se baja recién cuando el gráfico está por entrar en
// pantalla (no en la carga inicial). El espacio reserva su alto exacto para no mover el diseño (CLS).
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import type { Punto } from "@/lib/tipos";

const TendenciaHud = dynamic(() => import("./portada").then((m) => m.TendenciaHud), {
  ssr: false, loading: () => <div className="h-[150px]" aria-hidden />,
});

export function TendenciaHudDiferida({ datos }: { datos: Punto[] }) {
  const caja = useRef<HTMLDivElement>(null);
  const [cerca, setCerca] = useState(false);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setCerca(true); io.disconnect(); } }, { rootMargin: "200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={caja} className="min-h-[150px]">{cerca && <TendenciaHud datos={datos} />}</div>;
}
