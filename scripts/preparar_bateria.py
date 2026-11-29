"""Datos de "La batería del país": gas natural almacenado bajo tierra, semanal, por región, desde 2015.

    python scripts/preparar_bateria.py

Baja de la API v2 de la EIA (natural-gas/stor/wkly) las mismas seis series que usa el pipeline
(regiones Este, Medio Oeste, Centro Sur, Montaña, Pacífico y Lower 48), pero desde 2015 para poder
comparar cada semana con los cinco años anteriores. Escribe web/public/data/bateria.json con la fecha
de descarga. No estima ni completa nada. La clave se lee de .env y nunca se imprime.
"""

from __future__ import annotations

import json
import os
from datetime import date
from pathlib import Path

import requests
from dotenv import load_dotenv

RAIZ = Path(__file__).resolve().parents[1]
SALIDA = RAIZ / "web" / "public" / "data" / "bateria.json"
RUTA = "natural-gas/stor/wkly"
SERIES = {
    "NW2_EPG0_SWO_R31_BCF": ("R31", "Este"), "NW2_EPG0_SWO_R32_BCF": ("R32", "Medio Oeste"),
    "NW2_EPG0_SWO_R33_BCF": ("R33", "Centro Sur"), "NW2_EPG0_SWO_R34_BCF": ("R34", "Montaña"),
    "NW2_EPG0_SWO_R35_BCF": ("R35", "Pacífico"), "NW2_EPG0_SWO_R48_BCF": ("R48", "Lower 48 (total)"),
}


def main() -> int:
    load_dotenv(RAIZ / ".env", override=False)
    k = os.environ.get("EIA_API_KEY")
    if not k:
        raise SystemExit("Falta EIA_API_KEY (está en .env)")
    filas, off = [], 0
    while True:
        p = [("api_key", k), ("frequency", "weekly"), ("data[0]", "value"), ("start", "2015-01-01"),
             ("offset", str(off)), ("length", "5000")] + [("facets[series][]", s) for s in SERIES]
        r = requests.get(f"https://api.eia.gov/v2/{RUTA}/data/", params=p, timeout=180)
        r.raise_for_status()
        d = r.json()["response"]
        filas += d["data"]
        off += len(d["data"])
        if off >= int(d["total"]) or not d["data"]:
            break
    filas = [f for f in filas if f["value"] is not None and f["series"] in SERIES]
    semanas = sorted({f["period"] for f in filas})
    idx = {s: i for i, s in enumerate(semanas)}
    regiones = {c: {"nombre": n, "valores": [None] * len(semanas)} for c, n in SERIES.values()}
    for f in filas:
        regiones[SERIES[f["series"]][0]]["valores"][idx[f["period"]]] = round(float(f["value"]))
    salida = {"fuente": f"EIA API v2, {RUTA} (Weekly Natural Gas Storage Report)", "unidad": "Bcf",
              "fecha_descarga": date.today().isoformat(), "semanas": semanas, "regiones": regiones}
    SALIDA.write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    r48 = regiones["R48"]["valores"]
    suma = sum(regiones[c]["valores"][-1] or 0 for c in ("R31", "R32", "R33", "R34", "R35"))
    print(f"{len(semanas)} semanas ({semanas[0]} a {semanas[-1]}); Lower 48 última: {r48[-1]}, "
          f"suma de regiones: {suma}; {SALIDA.stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
