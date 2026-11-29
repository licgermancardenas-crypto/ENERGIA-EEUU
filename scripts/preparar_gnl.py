"""Datos del globo "El gas de EE. UU. al mundo": exportaciones anuales de GNL por terminal y país.

    python scripts/preparar_gnl.py

Fuentes:
- EIA API v2, natural-gas/move/poe2 (process ENG): exportaciones de gas natural licuado por punto de
  salida y país de destino, millones de pies cúbicos (MMcf), anuales desde 2016.
- Natural Earth 1:110m, países (dominio público): contornos del globo y punto de referencia de cada
  país (LABEL_X/LABEL_Y). El destino de cada arco es ese punto, no el puerto real de descarga.
- Terminales: capa de GNL que ya usa el sitio (web/public/data/geo/puntos.json). Plaquemines no está
  en esa capa: se ubica en la parroquia de Plaquemines (LA) y se rotula como ubicación aproximada.

Los puntos de salida terrestres (camión o contenedor por la frontera) se agrupan como "otros puntos".
Escribe web/public/data/gnl/{flujos,mundo}.json. No estima nada. La clave sale de .env y no se imprime.
"""

from __future__ import annotations

import json
import os
import re
from collections import defaultdict
from datetime import date
from pathlib import Path

import requests
from dotenv import load_dotenv

RAIZ = Path(__file__).resolve().parents[1]
NE = RAIZ / "data" / "descargas" / "natural-earth" / "ne_110m_admin_0_countries.geojson"
SALIDA = RAIZ / "web" / "public" / "data" / "gnl"
RUTA = "natural-gas/move/poe2"

# código de punto de salida de la EIA -> nombre de la terminal en la capa del sitio
TERMINALES = {"YSPL": "Sabine Pass", "YCRP": "Corpus Christi", "YCAM": "Cameron LNG", "YFPT": "Freeport",
              "YCCPL": "Calcasieu Pass", "YCPT": "Cove Point LNG", "YELBA": "Elba Island", "YPLAQ": "Plaquemines"}
# destinos que el mapa 1:110m no trae (islas chicas) o que la API rotula mal: punto de referencia en la capital
EXTRA = {"NBA": ("BHR", "Baréin", 50.58, 26.22), "NSN": ("SGP", "Singapur", 103.82, 1.35),
         "NBB": ("BRB", "Barbados", -59.6, 13.1), "NAC": ("ATG", "Antigua y Barbuda", -61.85, 17.12),
         "NM6": ("MLT", "Malta", 14.51, 35.9)}
APROX = {"Plaquemines": (-89.62, 29.43, "Plaquemines, LA (aprox.)")}


def bajar() -> list[dict]:
    load_dotenv(RAIZ / ".env", override=False)
    k = os.environ.get("EIA_API_KEY")
    if not k:
        raise SystemExit("Falta EIA_API_KEY (está en .env)")
    filas, off = [], 0
    while True:
        p = [("api_key", k), ("frequency", "annual"), ("data[0]", "value"), ("facets[process][]", "ENG"),
             ("start", "2016"), ("offset", str(off)), ("length", "5000")]
        r = requests.get(f"https://api.eia.gov/v2/{RUTA}/data/", params=p, timeout=180)
        r.raise_for_status()
        d = r.json()["response"]
        filas += d["data"]
        off += len(d["data"])
        if off >= int(d["total"]) or not d["data"]:
            return [f for f in filas if f["value"] is not None and f["units"] == "MMCF"]


def redondear(c, n=1):
    return [redondear(x, n) for x in c] if isinstance(c[0], list) else [round(c[0], n), round(c[1], n)]


NE_URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson"


def main() -> int:
    filas = bajar()
    if not NE.exists():  # en GitHub Actions no está la descarga local: se baja la misma capa pública
        NE.parent.mkdir(parents=True, exist_ok=True)
        r = requests.get(NE_URL, timeout=120)
        r.raise_for_status()
        NE.write_bytes(r.content)
    ne = json.loads(NE.read_text(encoding="utf-8"))
    paises_ne = {}
    for f in ne["features"]:
        p = f["properties"]
        paises_ne[p["ADM0_A3"]] = {"nombre": p.get("NAME_ES") or p["NAME"], "lon": round(p["LABEL_X"], 2), "lat": round(p["LABEL_Y"], 2)}
    for iso, nombre, lon, lat in EXTRA.values():
        paises_ne[iso] = {"nombre": nombre, "lon": lon, "lat": lat, "referencia": "capital"}
    sitio = {g["nombre"]: g for g in json.loads((RAIZ / "web/public/data/geo/puntos.json").read_text(encoding="utf-8"))["gnl"]}

    flujos: dict[tuple[str, str], dict[str, float]] = defaultdict(dict)
    total_pais: dict[str, dict[str, float]] = defaultdict(dict)
    for f in filas:
        punto, destino = f["duoarea"].split("-")
        iso = EXTRA[destino][0] if destino in EXTRA else f["area-name"]
        if destino == "Z00":
            # total de una terminal (o de EE. UU.) a todos los destinos: no es un arco
            if punto == "NUS":
                total_pais["_EEUU"][f["period"]] = float(f["value"])
            continue
        v, a = float(f["value"]), f["period"]
        if f["series-description"].startswith(("Liquefied U.S.", "U.S. Liquefied")):
            total_pais[iso][a] = v  # total del país de destino (control)
            continue
        t = TERMINALES.get(punto, "OTROS")
        flujos[(t, iso)][a] = flujos[(t, iso)].get(a, 0) + v

    # Algunos años (2019-2022) la suma de filas terminal -> país queda por debajo del total nacional de
    # la EIA porque faltan filas de algunos países. Ese año, si la diferencia entre el total publicado
    # por país y sus filas explica el faltante nacional (±1 %), se agrega como "terminal no informada".
    # En años donde los totales por país suman de más (2024-2025) no se toca nada.
    no_inf = 0.0
    for a in sorted({a for v in flujos.values() for a in v}):
        nac = total_pais["_EEUU"].get(a, 0)
        falta = nac - sum(v.get(a, 0) for v in flujos.values())
        if falta <= 1:
            continue
        restos = {}
        for iso, por_anio in total_pais.items():
            if iso != "_EEUU" and por_anio.get(a):
                r = por_anio[a] - sum(v.get(a, 0) for (t2, i2), v in flujos.items() if i2 == iso)
                if r > 0.5:
                    restos[iso] = r
        if abs(sum(restos.values()) - falta) / falta < 0.01:
            for iso, r in restos.items():
                flujos[("SIN_TERMINAL", iso)][a] = r
            no_inf += sum(restos.values())
        else:
            print(f"{a}: faltan {falta:,.0f} MMcf sin poder asignarlos por país (no se agregan)")
    print(f"volumen con terminal no informada (todos los años): {no_inf:,.0f} MMcf")
    terminales = []
    for nombre in sorted(set(TERMINALES.values())):
        if nombre in sitio:
            terminales.append({"k": nombre, "nombre": nombre, "lon": sitio[nombre]["lon"], "lat": sitio[nombre]["lat"], "aprox": False})
        else:
            lon, lat, rot = APROX[nombre]
            terminales.append({"k": nombre, "nombre": rot, "lon": lon, "lat": lat, "aprox": True})
    sin_pais = sorted({iso for (_, iso) in flujos if iso not in paises_ne})
    anios = sorted({a for v in flujos.values() for a in v})
    salida = {
        "fuente": f"EIA API v2, {RUTA} (process ENG): exportaciones de GNL por punto de salida y país, anuales",
        "unidad": "millones de pies cúbicos (MMcf)", "fecha_descarga": date.today().isoformat(), "anios": anios,
        "terminales": terminales,
        "paises": {iso: paises_ne[iso] for iso in sorted({iso for (_, iso) in flujos}) if iso in paises_ne},
        "sin_ubicacion": sin_pais,
        "flujos": [{"t": t, "p": iso, "v": v} for (t, iso), v in sorted(flujos.items())],
        "total_por_pais": total_pais,
        "nota_sin_terminal": "SIN_TERMINAL: diferencia entre el total que la EIA publica por país y la suma de sus filas por terminal.",
        "nota": "OTROS agrupa los puntos de salida terrestres (camión o contenedor por la frontera).",
    }
    SALIDA.mkdir(parents=True, exist_ok=True)
    (SALIDA / "flujos.json").write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    mundo = {"type": "FeatureCollection", "features": [
        {"type": "Feature", "properties": {"k": f["properties"]["ADM0_A3"]},
         "geometry": {"type": f["geometry"]["type"], "coordinates": redondear(f["geometry"]["coordinates"])}}
        for f in ne["features"]]}
    (SALIDA / "mundo.json").write_text(json.dumps(mundo, separators=(",", ":")), encoding="utf-8")

    # controles
    for a in anios[-3:]:
        arcos = sum(v.get(a, 0) for v in flujos.values())
        tot = sum(v.get(a, 0) for k2, v in total_pais.items() if k2 != "_EEUU")
        print(f"{a}: suma de arcos {arcos:,.0f} MMcf, suma de totales por país {tot:,.0f} MMcf, "
              f"total EE. UU. {total_pais['_EEUU'].get(a, 0):,.0f} MMcf, {sum(1 for v in flujos.values() if v.get(a))} arcos")
    print("países sin ubicación en Natural Earth:", sin_pais)
    for f in ("flujos.json", "mundo.json"):
        print(f, (SALIDA / f).stat().st_size // 1024, "KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
