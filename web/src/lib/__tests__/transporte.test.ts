// "Cómo viaja el petróleo": datos coherentes y sin dobles conteos.
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const t = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/transporte.json"), "utf-8"));
const R = ["R10", "R20", "R30", "R40", "R50"];

describe("transporte de crudo entre regiones", () => {
  it("solo usa las cinco regiones principales (sin subregiones que contarían dos veces)", () => {
    for (const r of t.rutas) {
      expect(R).toContain(r.o);
      expect(R).toContain(r.d);
      expect(r.o).not.toBe(r.d);
      expect(["ducto", "barco", "tren"]).toContain(r.modo);
      expect(r.v.length).toBe(t.meses.length);
    }
  });

  it("ducto + barco + tren coincide con el total combinado de la EIA (±0,5 %)", () => {
    expect(t.dif_max_control).toBeLessThan(0.005);
  });

  it("no hay valores negativos", () => {
    for (const r of t.rutas) for (const v of r.v) if (v != null) expect(v).toBeGreaterThanOrEqual(0);
  });

  it("productos refinados: cinco regiones, tres medios y sin negativos", () => {
    expect(t.productos.rutas.length).toBeGreaterThan(0);
    for (const r of t.productos.rutas) {
      expect(R).toContain(r.o);
      expect(R).toContain(r.d);
      expect(["ducto", "barco", "tren"]).toContain(r.modo);
      expect(r.v.length).toBe(t.meses.length);
      for (const v of r.v) if (v != null) expect(v).toBeGreaterThanOrEqual(0);
    }
  });
});
