// Imagen de vista previa al compartir la portada (WhatsApp, LinkedIn, X): "La semana en 30 segundos",
// generada en cada build con los mismos tres movimientos semanales que muestra la portada.
import { ImageResponse } from "next/og";

import { cargarDatos } from "@/lib/datos";
import { pctTexto, semana } from "@/lib/semana";

export const dynamic = "force-static";
export const alt = "Pulso Energético de EE. UU.: la semana en 30 segundos, con datos de la EIA";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Imagen() {
  const mov = semana(cargarDatos());
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 56,
        background: "linear-gradient(135deg, #05070f 0%, #0b1f3a 100%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 24, color: "#5fb3e6", letterSpacing: 2 }}>PULSO ENERGÉTICO DE EE. UU.</div>
        <div style={{ display: "flex", fontSize: 60, fontWeight: 700, marginTop: 8 }}>La semana en 30 segundos</div>
        <div style={{ display: "flex", gap: 24, marginTop: 44 }}>
          {mov.map((x) => (
            <div key={x.clave} style={{ display: "flex", flexDirection: "column", flex: 1, padding: 24, borderRadius: 12,
              border: "2px solid #5fb3e6", background: "rgba(11,31,58,0.8)" }}>
              <div style={{ display: "flex", fontSize: 22, color: "#9db7dd" }}>{x.nombre}</div>
              <div style={{ display: "flex", fontSize: 64, fontWeight: 700, marginTop: 8, color: x.sube ? "#8fd3a8" : "#f0a347" }}>{pctTexto(x.pct)}</div>
              <div style={{ display: "flex", fontSize: 22, marginTop: 6 }}>{x.valor}</div>
              <div style={{ display: "flex", fontSize: 18, marginTop: 4, color: "#b8c6dc" }}>semana al {x.fecha}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", marginTop: "auto", fontSize: 20, color: "#9db7dd" }}>
          Datos oficiales de la EIA · energia-eeuu.vercel.app · Autor: Germán Cárdenas
        </div>
      </div>
    ),
    size,
  );
}
