"""Lista de localidades para el buscador "¿Cómo llega a tu ciudad?" (/distribucion).

    python -I scripts/preparar_ciudades.py

Fuente: U.S. Census Bureau, Gazetteer de lugares 2024 (2024_Gaz_place_national.txt, dominio público):
ciudades, pueblos y lugares designados por el censo (CDP) con su punto interno (lat/lon).
Se descarga a data/descargas/census/gaz2024 (fuera del repo) si no está.
Escribe web/public/data/ciudades.json: [nombre, estado, lat, lon] por localidad (coordenadas a 3 decimales,
unos 100 m), con el tipo de lugar quitado del nombre ("Abbeville city" -> "Abbeville").
"""

import io
import json
import re
import urllib.request
import zipfile
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
DIR = RAIZ / "data" / "descargas" / "census" / "gaz2024"
TXT = DIR / "2024_Gaz_place_national.txt"
URL = "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_place_national.zip"
SALIDA = RAIZ / "web" / "public" / "data" / "ciudades.json"
TIPO = re.compile(r"\s+(city and borough|consolidated government \(balance\)|metropolitan government \(balance\)|"
                  r"unified government \(balance\)|urban county|municipality|comunidad|zona urbana|city|town|village|"
                  r"borough|CDP|corporation)(\s+\(balance\))?$", re.I)


def main() -> int:
    if not TXT.exists():
        DIR.mkdir(parents=True, exist_ok=True)
        datos = urllib.request.urlopen(urllib.request.Request(URL, headers={"User-Agent": "pulso-energetico/1.0"}), timeout=120).read()
        zipfile.ZipFile(io.BytesIO(datos)).extractall(DIR)
    filas = []
    with TXT.open(encoding="utf-8") as f:
        cab = [c.strip() for c in next(f).split("\t")]
        i = {c: n for n, c in enumerate(cab)}
        for linea in f:
            c = [x.strip() for x in linea.split("\t")]
            nombre = TIPO.sub("", c[i["NAME"]]).strip() or c[i["NAME"]]
            filas.append([nombre, c[i["USPS"]], round(float(c[i["INTPTLAT"]]), 3), round(float(c[i["INTPTLONG"]]), 3)])
    filas.sort(key=lambda x: (x[0], x[1]))
    salida = {"fuente": "U.S. Census Bureau, Gazetteer de lugares 2024 (dominio público)", "fecha_descarga": date.today().isoformat(),
              "campos": ["nombre", "estado", "lat", "lon"], "filas": filas}
    SALIDA.write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(filas), "localidades;", SALIDA.stat().st_size // 1024, "KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
