// Molde de las imágenes de vista previa al compartir (1200 × 630), generadas en la build.
// Solo muestran datos que la página ya publica, con su fecha.
import { ImageResponse } from "next/og";

export interface CifraOG { rotulo: string; valor: string; detalle: string }

export function imagenOG(titulo: string, bajada: string, cifras: CifraOG[]) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 56,
        background: "linear-gradient(135deg, #05070f 0%, #0b1f3a 100%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 24, color: "#5fb3e6", letterSpacing: 2 }}>PULSO ENERGÉTICO DE EE. UU.</div>
        <div style={{ display: "flex", fontSize: 58, fontWeight: 700, marginTop: 8 }}>{titulo}</div>
        <div style={{ display: "flex", fontSize: 24, color: "#c9d4e5", marginTop: 6 }}>{bajada}</div>
        <div style={{ display: "flex", gap: 24, marginTop: 36 }}>
          {cifras.map((c) => (
            <div key={c.rotulo} style={{ display: "flex", flexDirection: "column", flex: 1, padding: 24, borderRadius: 12,
              border: "2px solid #f08a4b", background: "rgba(11,31,58,0.8)" }}>
              <div style={{ display: "flex", fontSize: 22, color: "#9db7dd" }}>{c.rotulo}</div>
              <div style={{ display: "flex", fontSize: 56, fontWeight: 700, marginTop: 8, color: "#f5a26b" }}>{c.valor}</div>
              <div style={{ display: "flex", fontSize: 20, marginTop: 6, color: "#e9dccf" }}>{c.detalle}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", marginTop: "auto", fontSize: 20, color: "#9db7dd" }}>
          Datos oficiales de la EIA · energia-eeuu.vercel.app · Autor: Germán Cárdenas
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}

export const n = (v: number, d = 0) => new Intl.NumberFormat("es-AR", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const MESES = ["ene.", "feb.", "mar.", "abr.", "may.", "jun.", "jul.", "ago.", "sep.", "oct.", "nov.", "dic."];
export const mesCorto = (p: string) => `${MESES[Number(p.slice(5, 7)) - 1]} ${p.slice(0, 4)}`;
export const dia = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
