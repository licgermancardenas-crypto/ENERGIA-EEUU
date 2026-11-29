// "La batería del país" tiene que ser coherente con el almacenamiento que ya muestra el sitio.
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { cargarDatos } from "../datos";

const b = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/bateria.json"), "utf-8"));
const R = ["R31", "R32", "R33", "R34", "R35"];

describe("batería del país", () => {
  it("cada región tiene un valor por semana y alcanza para comparar con 5 años", () => {
    for (const k of [...R, "R48"]) expect(b.regiones[k].valores.length).toBe(b.semanas.length);
    expect(b.semanas.length).toBeGreaterThan(52 * 6);
  });

  it("las cinco regiones suman el Lower 48 (±3 Bcf por redondeo) en todas las semanas", () => {
    b.semanas.forEach((s: string, i: number) => {
      const suma = R.reduce((t, k) => t + b.regiones[k].valores[i], 0);
      expect(Math.abs(suma - b.regiones.R48.valores[i]), s).toBeLessThanOrEqual(3);
    });
  });

  it("la última semana coincide con el gas almacenado del sitio si es la misma fecha", () => {
    const u = cargarDatos().ultimo.NW2_EPG0_SWO_R48_BCF_W;
    const i = b.semanas.indexOf(u?.fecha);
    if (!u || i < 0) return;
    expect(b.regiones.R48.valores[i]).toBe(u.valor);
  });
});
