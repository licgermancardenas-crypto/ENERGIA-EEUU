// "La semana en 30 segundos": los tres datos SEMANALES nacionales que más se movieron respecto de la
// semana anterior, usando solo la variación que ya calcula el pipeline (ultimo_dato.json).
// No explica causas: informa valor, cambio y fecha.
import type { Datos } from "./tipos";

interface Def { nombre: string; unidad: (v: number) => string; cambio: (abs: number) => string }
const n = (v: number, d = 0) => new Intl.NumberFormat("es-AR", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const signo = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "±");
const usd = (d: number): Def["unidad"] => (v) => `US$ ${n(v, d)} por galón`;

const SERIES: Record<string, Def> = {
  EMM_EPMR_PTE_NUS_DPG_W: { nombre: "Gasolina regular", unidad: usd(3), cambio: (a) => `${signo(a)}US$ ${n(Math.abs(a), 3)}` },
  EMD_EPD2D_PTE_NUS_DPG_W: { nombre: "Diésel", unidad: usd(3), cambio: (a) => `${signo(a)}US$ ${n(Math.abs(a), 3)}` },
  WCESTUS1_W: { nombre: "Inventario de crudo comercial", unidad: (v) => `${n(v)} miles de barriles`, cambio: (a) => `${signo(a)}${n(Math.abs(a))} miles de barriles` },
  WCSSTUS1_W: { nombre: "Reserva Estratégica de Petróleo", unidad: (v) => `${n(v)} miles de barriles`, cambio: (a) => `${signo(a)}${n(Math.abs(a))} miles de barriles` },
  WGTSTUS1_W: { nombre: "Inventario de gasolina", unidad: (v) => `${n(v)} miles de barriles`, cambio: (a) => `${signo(a)}${n(Math.abs(a))} miles de barriles` },
  WDISTUS1_W: { nombre: "Inventario de destilados", unidad: (v) => `${n(v)} miles de barriles`, cambio: (a) => `${signo(a)}${n(Math.abs(a))} miles de barriles` },
  NW2_EPG0_SWO_R48_BCF_W: { nombre: "Gas natural almacenado", unidad: (v) => `${n(v)} Bcf`, cambio: (a) => `${signo(a)}${n(Math.abs(a))} Bcf` },
  WPULEUS3_W: { nombre: "Uso de las refinerías", unidad: (v) => `${n(v, 1)} % de la capacidad`, cambio: (a) => `${signo(a)}${n(Math.abs(a), 1)} puntos` },
};

export interface Movimiento {
  clave: string; nombre: string; valor: string; cambio: string; pct: number; fecha: string; sube: boolean;
}

const dia = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** Los `cuantos` movimientos semanales más grandes (en valor absoluto de la variación porcentual). */
export function semana(d: Datos, cuantos = 3): Movimiento[] {
  return Object.entries(SERIES).flatMap(([k, def]) => {
    const u = d.ultimo[k];
    if (!u || u.variacion_abs == null || u.variacion_pct == null) return [];
    return [{ clave: k, nombre: def.nombre, valor: def.unidad(u.valor), cambio: def.cambio(u.variacion_abs),
      pct: u.variacion_pct, fecha: dia(u.fecha), sube: u.variacion_abs > 0 }];
  }).sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)).slice(0, cuantos);
}

export const pctTexto = (p: number) => `${signo(p)}${n(Math.abs(p) * 100, 1)} %`;
