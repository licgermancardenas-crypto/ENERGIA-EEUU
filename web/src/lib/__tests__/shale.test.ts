// El timelapse del shale tiene que ser coherente con los datos que ya publica el sitio.
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { cargarDatos } from "../datos";

const s = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/petroleo/shale.json"), "utf-8"));

describe("timelapse del shale", () => {
  it("todas las series tienen un valor por mes", () => {
    for (const v of [s.nacional, s.offshore_golfo, ...Object.values(s.estados)] as unknown[][]) expect(v.length).toBe(s.meses.length);
  });

  it("los meses están ordenados y sin repetir", () => {
    expect([...s.meses].sort()).toEqual(s.meses);
    expect(new Set(s.meses).size).toBe(s.meses.length);
  });

  it("estados + Golfo quedan a menos de 2 % del total nacional en cada mes", () => {
    s.meses.forEach((_: string, i: number) => {
      const nac = s.nacional[i];
      if (nac == null) return;
      const suma = (Object.values(s.estados) as (number | null)[][]).reduce((t, v) => t + (v[i] ?? 0), 0) + (s.offshore_golfo[i] ?? 0);
      expect(Math.abs(suma / nac - 1), s.meses[i]).toBeLessThan(0.02);
    });
  });

  it("el último total coincide con la producción que muestra el sitio (MCRFPUS2) si es el mismo mes", () => {
    const u = cargarDatos().ultimo.MCRFPUS2_M;
    const i = s.meses.indexOf(u?.fecha.slice(0, 7));
    if (!u || i < 0) return; // meses distintos: se actualizan en días distintos
    expect(s.nacional[i]).toBeCloseTo(u.valor, 0);
  });
});
