"""Datos del timelapse "La revolución del shale" (portada / página de petróleo).

    python scripts/preparar_shale.py

Baja de la API v2 de la EIA la producción MENSUAL de crudo por estado (petroleum/crd/crpdn,
process FPF, product EPC0, miles de barriles por día) desde 2005, más el total de EE. UU. (NUS) y el
Golfo de México federal offshore (R3FM), y la deja en web/public/data/petroleo/shale.json con la
fecha de descarga. No estima ni completa nada: si un estado no tiene dato en un mes, queda null.
La clave se lee de .env (EIA_API_KEY) y nunca se imprime.
"""

from __future__ import annotations

import json
import os
from datetime import date
from pathlib import Path
from typing import Any

import requests
from dotenv import load_dotenv

RAIZ = Path(__file__).resolve().parents[1]
SALIDA = RAIZ / "web" / "public" / "data" / "petroleo" / "shale.json"
API = "https://api.eia.gov/v2/"
RUTA = "petroleum/crd/crpdn"
DESDE = "2005-01"


def api(facets: dict[str, list[str]]) -> list[dict[str, Any]]:
    load_dotenv(RAIZ / ".env", override=False)
    k = os.environ.get("EIA_API_KEY")
    if not k:
        raise SystemExit("Falta EIA_API_KEY (está en .env)")
    filas, off = [], 0
    while True:
        p: list[tuple[str, str]] = [("api_key", k), ("frequency", "monthly"), ("data[0]", "value"),
                                     ("start", DESDE), ("offset", str(off)), ("length", "5000")]
        for f, vs in facets.items():
            p += [(f"facets[{f}][]", v) for v in vs]
        r = requests.get(API + RUTA + "/data/", params=p, timeout=180)
        r.raise_for_status()
        d = r.json()["response"]
        filas += d["data"]
        off += len(d["data"])
        if off >= int(d["total"]) or not d["data"]:
            return filas


def main() -> int:
    filas = [f for f in api({"process": ["FPF"], "product": ["EPC0"]})
             if f["units"] == "MBBL/D" and f["value"] is not None]
    meses = sorted({f["period"] for f in filas})
    idx = {m: i for i, m in enumerate(meses)}
    serie = lambda: [None] * len(meses)  # noqa: E731
    estados: dict[str, list[float | None]] = {}
    nacional, offshore = serie(), serie()
    for f in filas:
        area, v, i = f["duoarea"], round(float(f["value"]), 1), idx[f["period"]]
        if area.startswith("S") and len(area) == 3:
            estados.setdefault(area[1:], serie())[i] = v
        elif area == "NUS":
            nacional[i] = v
        elif area == "R3FM":
            offshore[i] = v
    # control: el último mes con total nacional y cuántos estados lo tienen
    ult = max(i for i, v in enumerate(nacional) if v is not None)
    con_dato = sum(1 for s in estados.values() if s[ult] is not None)
    salida = {
        "fuente": "EIA API v2, petroleum/crd/crpdn (process FPF, product EPC0), mensual",
        "unidad": "miles de barriles por día",
        "fecha_descarga": date.today().isoformat(),
        "nota": "Producción de crudo en campo por estado. El Golfo de México federal (offshore) va aparte: no pertenece a ningún estado.",
        "meses": meses, "nacional": nacional, "offshore_golfo": offshore, "estados": estados,
    }
    SALIDA.write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(meses)} meses ({meses[0]} a {meses[-1]}), {len(estados)} estados; "
          f"último total nacional {meses[ult]}: {nacional[ult]} ({con_dato} estados con dato); "
          f"{SALIDA.stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
