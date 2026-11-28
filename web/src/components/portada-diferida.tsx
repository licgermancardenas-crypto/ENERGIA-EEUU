"use client";

// Gráficos del hero cargados después del primer pintado (Recharts y d3 no van en la carga inicial).
// Cada espacio reserva su alto exacto para no mover el diseño (CLS).
import dynamic from "next/dynamic";

export const TendenciaHudDiferida = dynamic(() => import("./portada").then((m) => m.TendenciaHud), {
  ssr: false, loading: () => <div className="h-[150px]" aria-hidden />,
});
