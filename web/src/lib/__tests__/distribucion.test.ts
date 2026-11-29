// "Cómo llega a tu ciudad": terminales y localidades completas y bien ubicadas.
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { ESTADOS, siglaDe } from "../estados-us";

const leer = (r: string) => JSON.parse(readFileSync(path.join(process.cwd(), "public", r), "utf-8"));

describe("distribución hasta la ciudad", () => {
  const term = leer("data/petroleo/terminales.json");
  const meta = leer("data/petroleo/meta.json");
  const ciu = leer("data/ciudades.json");

  it("la cantidad de terminales coincide con la que registra la capa", () => {
    expect(term.features.length).toBe(meta.capas.terminales.elementos);
  });

  it("cada terminal tiene un estado reconocido y coordenadas válidas", () => {
    for (const f of term.features) {
      expect(siglaDe(f.properties.estado), f.properties.estado).toBeTruthy();
      const [lon, lat] = f.geometry.coordinates;
      expect(Math.abs(lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(lon)).toBeLessThanOrEqual(180);
    }
  });

  it("las localidades tienen nombre, estado conocido y coordenadas", () => {
    expect(ciu.filas.length).toBeGreaterThan(30000);
    for (const [nombre, estado, lat, lon] of ciu.filas as [string, string, number, number][]) {
      expect(nombre.length).toBeGreaterThan(0);
      expect(ESTADOS[estado], estado).toBeTruthy();
      expect(Math.abs(lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(lon)).toBeLessThanOrEqual(180);
    }
  });
});
