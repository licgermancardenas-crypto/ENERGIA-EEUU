"""Datos de "Cómo viaja el petróleo": movimientos de crudo entre las cinco regiones (PADD) de EE. UU.
por ducto, por buque tanque y barcaza, y por tren.

    python scripts/preparar_transporte.py

Fuente: EIA API v2, petroleum/move/{pipe,tb,rail} (producto EPC0, crudo), mensual desde 2010 (el tren
empieza en 2010). Cada fila es lo que una región RECIBE de otra, en miles de barriles en el mes.
Se usan solo las cinco regiones principales (R10 a R50): las subregiones (por ejemplo R1Y, Atlántico
Central) ya están dentro de su región y sumarlas contaría dos veces.
Control: la suma de los tres medios se compara con el total combinado que publica la EIA
(petroleum/move/ptb). Escribe web/public/data/transporte.json. No estima nada; la clave sale de .env.
"""

from __future__ import annotations

import json
import os
import time
from collections import defaultdict
from datetime import date
from pathlib import Path

import requests
from dotenv import load_dotenv

RAIZ = Path(__file__).resolve().parents[1]
SALIDA = RAIZ / "web" / "public" / "data" / "transporte.json"
PADD = {"R10": "Costa Este", "R20": "Medio Oeste", "R30": "Costa del Golfo", "R40": "Montañas", "R50": "Costa Oeste"}
MODOS = {"pipe": "ducto", "tb": "barco", "rail": "tren"}
DESDE = "2010-01"


def bajar(ruta: str, k: str, producto: str = "EPC0") -> list[dict]:
    filas, off = [], 0
    while True:
        p = [("api_key", k), ("frequency", "monthly"), ("data[0]", "value"), ("facets[product][]", producto),
             ("start", DESDE), ("offset", str(off)), ("length", "5000")]
        for intento in range(4):
            try:
                r = requests.get(f"https://api.eia.gov/v2/petroleum/move/{ruta}/data/", params=p, timeout=180)
                r.raise_for_status()
                break
            except requests.RequestException:
                if intento == 3:
                    raise
                time.sleep(5)
        d = r.json()["response"]
        filas += d["data"]
        off += len(d["data"])
        if off >= int(d["total"]) or not d["data"]:
            return [f for f in filas if f["value"] is not None and f["units"] == "MBBL"]


def par(duoarea: str) -> tuple[str, str] | None:
    """'R30-R20' = la Costa del Golfo recibe del Medio Oeste -> (origen R20, destino R30)."""
    partes = duoarea.split("-")
    if len(partes) != 2 or partes[0] not in PADD or partes[1] not in PADD or partes[0] == partes[1]:
        return None
    return partes[1], partes[0]


def main() -> int:
    load_dotenv(RAIZ / ".env", override=False)
    k = os.environ.get("EIA_API_KEY")
    if not k:
        raise SystemExit("Falta EIA_API_KEY (está en .env)")
    por_modo: dict[str, dict[tuple[str, str], dict[str, float]]] = {}
    for ruta, modo in MODOS.items():
        m: dict[tuple[str, str], dict[str, float]] = defaultdict(dict)
        for f in bajar(ruta, k):
            od = par(f["duoarea"])
            if od:
                m[od][f["period"]] = float(f["value"])
        por_modo[modo] = m
    combinado: dict[tuple[str, str], dict[str, float]] = defaultdict(dict)
    for f in bajar("ptb", k):
        od = par(f["duoarea"])
        if od:
            combinado[od][f["period"]] = float(f["value"])

    meses = sorted({p for m in por_modo.values() for v in m.values() for p in v})
    rutas = []
    for modo, m in por_modo.items():
        for (o, d), v in sorted(m.items()):
            serie = [v.get(p) for p in meses]
            if any(x for x in serie):
                rutas.append({"o": o, "d": d, "modo": modo, "v": serie})

    # control: ducto + barco + tren contra el total combinado de la EIA, por año
    dif_max = 0.0
    for anio in sorted({p[:4] for p in meses}):
        suma = sum(x or 0 for r in rutas for p, x in zip(meses, r["v"]) if p.startswith(anio))
        comb = sum(v for od in combinado.values() for p, v in od.items() if p.startswith(anio))
        if comb:
            dif = suma / comb - 1
            dif_max = max(dif_max, abs(dif))
            print(f"{anio}: tres medios {suma:,.0f} | combinado EIA {comb:,.0f} miles de barriles | dif {dif * 100:+.2f} %")
    # productos refinados (total EPP0): la EIA los publica por ducto y por barco; por tren solo publica
    # algunos productos sueltos, así que el tren sale de la resta contra el total combinado (ver abajo)
    prod_modo: dict[str, dict[tuple[str, str], dict[str, float]]] = {}
    for ruta, modo in (("pipe", "ducto"), ("tb", "barco")):
        m2: dict[tuple[str, str], dict[str, float]] = defaultdict(dict)
        for f in bajar(ruta, k, "EPP0"):
            od = par(f["duoarea"])
            if od:
                m2[od][f["period"]] = float(f["value"])
        prod_modo[modo] = m2
    prod_comb: dict[tuple[str, str], dict[str, float]] = defaultdict(dict)
    for f in bajar("ptb", k, "EPP0"):
        od = par(f["duoarea"])
        if od:
            prod_comb[od][f["period"]] = float(f["value"])
    # tren de productos = total combinado de la EIA - ducto - barco (identidad de la propia EIA, por ruta y mes)
    tren_prod: dict[tuple[str, str], dict[str, float]] = defaultdict(dict)
    negativos = 0
    for od, v in prod_comb.items():
        for per, comb in v.items():
            resto = comb - prod_modo["ducto"].get(od, {}).get(per, 0) - prod_modo["barco"].get(od, {}).get(per, 0)
            if resto < -0.5:
                negativos += 1
            tren_prod[od][per] = max(0.0, resto)
    print(f"tren de productos por resta: {negativos} casos con resto negativo (se ponen en 0)")
    prod_modo["tren"] = tren_prod
    rutas_prod = []
    for modo, m2 in prod_modo.items():
        for (o, d), v in sorted(m2.items()):
            serie = [v.get(p) for p in meses]
            if any(x for x in serie):
                rutas_prod.append({"o": o, "d": d, "modo": modo, "v": serie})
    resto_tren = []
    for anio in sorted({p[:4] for p in meses}):
        suma = sum(x or 0 for r in rutas_prod for p, x in zip(meses, r["v"]) if p.startswith(anio))
        comb = sum(v for od in prod_comb.values() for p, v in od.items() if p.startswith(anio))
        if comb:
            resto_tren.append(1 - suma / comb)
            print(f"productos {anio}: tres medios {suma:,.0f} | combinado EIA {comb:,.0f} miles de barriles")
    salida = {"fuente": "EIA API v2, petroleum/move/pipe, tb y rail (crudo, EPC0), mensual",
              "control": "petroleum/move/ptb (total combinado de los tres medios)",
              "unidad": "miles de barriles en el mes (lo que recibe cada región de otra)",
              "fecha_descarga": date.today().isoformat(), "regiones": PADD, "meses": meses, "rutas": rutas,
              "dif_max_control": round(dif_max, 4),
              "productos": {"fuente": "EIA API v2, petroleum/move/pipe y tb (total de productos refinados, EPP0), mensual",
                            "nota": "Por tren la EIA no publica un total de productos: se calcula como el total combinado (move/ptb) menos ducto y barco, por ruta y mes.",
                            "rutas": rutas_prod}}
    SALIDA.write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(meses)} meses ({meses[0]} a {meses[-1]}), {len(rutas)} rutas; {SALIDA.stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
