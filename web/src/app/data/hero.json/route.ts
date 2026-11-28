// Datos livianos para los pulsos del hero, generados UNA vez en la build a partir de pulsos.json, que
// ya publica el sitio (no son datos nuevos): trayectos ILUSTRATIVOS desde el Henry Hub sobre la red de
// gasoductos de la EIA, simplificados a la escala de los 48 estados. La red, los oleoductos y las luces
// ya vienen dibujados en la imagen base (public/hero, scripts/preparar_hero_luces.py).
import { readFileSync } from "node:fs";
import path from "node:path";

export const dynamic = "force-static";

type Linea = number[][];
const leer = (rel: string) => JSON.parse(readFileSync(path.join(process.cwd(), "public", rel), "utf-8"));
const R = 20; // 1/20 de grado ≈ 5 km: a la escala del hero (48 estados) es ~1 px
const red = (v: number) => Math.round(v * R) / R;
const TOL = 0.04; // grados: ~1,5 px a la escala del hero

/** Douglas-Peucker sobre lon/lat (tolerancia en grados); conserva la 3.ª coordenada (km) de los puntos que quedan. */
function dp(l: Linea, tol: number): Linea {
  if (l.length < 3) return l;
  const marca = new Uint8Array(l.length); marca[0] = marca[l.length - 1] = 1;
  const pila: [number, number][] = [[0, l.length - 1]];
  while (pila.length) {
    const [i, j] = pila.pop()!;
    const [ax, ay] = l[i], [bx, by] = l[j];
    const dx = bx - ax, dy = by - ay, n = Math.hypot(dx, dy) || 1e-12;
    let max = -1, k = -1;
    for (let m = i + 1; m < j; m++) {
      const d = Math.abs(dy * l[m][0] - dx * l[m][1] + bx * ay - by * ax) / n;
      if (d > max) { max = d; k = m; }
    }
    if (max > tol) { marca[k] = 1; pila.push([i, k], [k, j]); }
  }
  return l.filter((_, i) => marca[i]);
}
/** Simplifica, redondea y saca puntos repetidos. */
function simplificar(l: Linea, extra = false): Linea {
  const out: Linea = [];
  for (const p of dp(l, TOL)) {
    const q = extra ? [red(p[0]), red(p[1]), Math.round(p[2])] : [red(p[0]), red(p[1])];
    const u = out[out.length - 1];
    if (!u || u[0] !== q[0] || u[1] !== q[1]) out.push(q);
  }
  return out;
}
/** Une los tramos de los pulsos en cadenas (el fin de uno es el inicio del siguiente, con el mismo km). */
function encadenar(tramos: Linea[], conKm = true): Linea[] {
  const clave = (p: number[]) => conKm ? `${p[0]},${p[1]},${Math.round(p[2])}` : `${p[0]},${p[1]}`;
  const porInicio = new Map<string, Linea[]>();
  for (const t of tramos) { const k = clave(t[0]); porInicio.set(k, [...(porInicio.get(k) ?? []), t]); }
  const usado = new Set<Linea>(), out: Linea[] = [];
  for (const t of tramos) {
    if (usado.has(t)) continue;
    usado.add(t);
    const cadena = [...t];
    for (;;) {
      const sig = (porInicio.get(clave(cadena[cadena.length - 1])) ?? []).find((x) => !usado.has(x));
      if (!sig) break;
      usado.add(sig); cadena.push(...sig.slice(1));
    }
    out.push(cadena);
  }
  return out;
}

export function GET() {
  const pul = leer("data/geo/pulsos.json");
  const hh = leer("data/geo/puntos.json").hubs.find((h: { nombre: string }) => h.nombre === "Henry Hub");
  const base = leer("hero/meta.json"); // recuadro y tamaño de la imagen base (scripts/preparar_hero_luces.py)
  const cuerpo = {
    nota: "Trayectos de los pulsos ILUSTRATIVOS desde el Henry Hub sobre la red de gasoductos de la EIA; no es flujo medido.",
    base: { recuadro: base.recuadro, zoom: base.zoom, ancho: base.ancho, alto: base.alto },
    pulsos: { max_km: Math.round(pul.max_km), trayectos: encadenar(pul.trayectos as Linea[]).map((t) => simplificar(t, true))
      // solo cadenas de 40 km o más: pulsos sobre los troncales (más sutil y ~28 KB en vez de ~90)
      .filter((t) => t.length > 1 && t[t.length - 1][2] - t[0][2] >= 40) },
    hh: hh ? [hh.lon, hh.lat] : null,
  };
  return Response.json(cuerpo);
}
