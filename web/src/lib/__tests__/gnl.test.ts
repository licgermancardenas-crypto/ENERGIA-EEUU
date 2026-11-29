// El globo del GNL: los arcos terminal -> país de cada año tienen que sumar el total de EE. UU.
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const f = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/gnl/flujos.json"), "utf-8"));

describe("globo del GNL", () => {
  it("la suma de los arcos de cada año coincide con el total de EE. UU. (±0,01 %)", () => {
    for (const a of f.anios as string[]) {
      const total = f.total_por_pais._EEUU[a];
      const arcos = (f.flujos as { v: Record<string, number> }[]).reduce((s, x) => s + (x.v[a] ?? 0), 0);
      expect(Math.abs(arcos / total - 1), a).toBeLessThan(0.0001);
    }
  });

  it("todos los destinos y terminales tienen ubicación", () => {
    expect(f.sin_ubicacion).toEqual([]);
    const terms = new Set([...f.terminales.map((t: { k: string }) => t.k), "OTROS", "SIN_TERMINAL"]);
    for (const x of f.flujos) {
      expect(f.paises[x.p], x.p).toBeTruthy();
      expect(terms.has(x.t), x.t).toBe(true);
    }
  });
});
