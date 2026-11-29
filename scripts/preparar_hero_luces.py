"""Base nocturna del hero de la portada: luces VIIRS Black Marble 2016 (NASA GIBS, datos de mision
NASA) recortadas a los 48 estados en Web Mercator, y una version compuesta con la red de gasoductos,
los oleoductos y el Henry Hub (para celular y para navegadores sin canvas).

Uso: python -I scripts/preparar_hero_luces.py <raiz_del_repo>
Los mosaicos se guardan en data/descargas/gibs (fuera del repo) y no se vuelven a bajar.
"""
import io
import json
import math
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw

RAIZ = Path(sys.argv[1])
CACHE = RAIZ / "data" / "descargas" / "gibs" / "black_marble_2016"
SALIDA = RAIZ / "web" / "public" / "hero"
URL = ("https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/"
       "GoogleMapsCompatible_Level8/{z}/{y}/{x}.png")
Z = 6
OESTE, SUR, ESTE, NORTE = -125.0, 24.0, -66.5, 49.5  # mismo recuadro que LOWER48 en la web


def px(lon, lat, z=Z):
    n = 256 * 2 ** z
    x = (lon + 180) / 360 * n
    s = math.sin(math.radians(lat))
    y = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
    return x, y


def mosaico(x, y):
    f = CACHE / f"{Z}_{x}_{y}.png"
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(URL.format(z=Z, x=x, y=y), headers={"User-Agent": "pulso-energetico/1.0"})
        f.write_bytes(urllib.request.urlopen(req, timeout=60).read())
        time.sleep(0.2)
    return Image.open(io.BytesIO(f.read_bytes())).convert("RGB")


def main():
    x0, y0 = px(OESTE, NORTE)
    x1, y1 = px(ESTE, SUR)
    tx0, ty0, tx1, ty1 = int(x0 // 256), int(y0 // 256), int(x1 // 256), int(y1 // 256)
    lienzo = Image.new("RGB", ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
    for tx in range(tx0, tx1 + 1):
        for ty in range(ty0, ty1 + 1):
            lienzo.paste(mosaico(tx, ty), ((tx - tx0) * 256, (ty - ty0) * 256))
    caja = (round(x0 - tx0 * 256), round(y0 - ty0 * 256), round(x1 - tx0 * 256), round(y1 - ty0 * 256))
    luces = lienzo.crop(caja)
    SALIDA.mkdir(parents=True, exist_ok=True)
    print("recorte", luces.size, "mosaicos", (tx1 - tx0 + 1) * (ty1 - ty0 + 1))

    # version compuesta (celular y sin canvas): misma red que dibuja el canvas
    datos = RAIZ / "web" / "public" / "data"
    gas = json.loads((datos / "geo" / "mapa_red.geojson").read_text(encoding="utf-8"))
    ole = json.loads((datos / "petroleo" / "oleoductos.json").read_text(encoding="utf-8"))
    hh = next(h for h in json.loads((datos / "geo" / "puntos.json").read_text(encoding="utf-8"))["hubs"] if h["nombre"] == "Henry Hub")
    for w in (800, 1600, 2400):
        k = w / luces.width
        im = luces.resize((w, round(luces.height * k)), Image.LANCZOS).convert("RGBA")
        capa = Image.new("RGBA", im.size)
        d = ImageDraw.Draw(capa)
        a = lambda lon, lat: ((px(lon, lat)[0] - x0) * k, (px(lon, lat)[1] - y0) * k)
        def lineas(fc):
            for f in fc["features"]:
                g = f["geometry"]
                for l in ([g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]):
                    yield f["properties"], [a(p[0], p[1]) for p in l]
        for p, l in lineas(gas):
            d.line(l, fill=(70, 150, 235, 150 if p.get("tipo") == "interestatal" else 80), width=max(1, round(w / 900)))
        for _, l in lineas(ole):
            d.line(l, fill=(240, 138, 75, 170), width=max(1, round(w / 900)))
        cx, cy = a(hh["lon"], hh["lat"])
        r = w / 160
        d.ellipse((cx - 2.2 * r, cy - 2.2 * r, cx + 2.2 * r, cy + 2.2 * r), fill=(240, 138, 75, 90))
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(240, 138, 75, 255), outline=(255, 255, 255, 255), width=max(1, round(w / 500)))
        im = Image.alpha_composite(im, capa).convert("RGB")
        im.save(SALIDA / f"compuesto-{w}.webp", quality=72, method=6)
        im.save(SALIDA / f"compuesto-{w}.avif", quality=45)
    # vista previa diminuta (va dentro del HTML): se ve desde el primer pintado mientras llega la imagen
    chica = Image.open(SALIDA / "compuesto-800.webp").convert("RGB").resize((48, round(48 * luces.height / luces.width)), Image.LANCZOS)
    b = io.BytesIO()
    chica.save(b, "WEBP", quality=50)
    import base64
    blur = "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
    meta = {"fuente": "NASA GIBS, VIIRS_Black_Marble (compuesto 2016)", "endpoint": URL.replace("{z}", str(Z)),
            "zoom": Z, "recuadro": [OESTE, SUR, ESTE, NORTE], "proyeccion": "EPSG:3857",
            "ancho": luces.width, "alto": luces.height, "blur": blur}
    (SALIDA / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    for f in sorted(SALIDA.iterdir()):
        print(f.name, f.stat().st_size // 1024, "KB")


main()
