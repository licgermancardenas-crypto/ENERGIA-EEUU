# Créditos de imágenes

## Portada (hero)

No usa fotos de stock. La base es una imagen generada con `scripts/preparar_hero_luces.py`:

| Archivo | Fuente | URL | Autor | Licencia | Fecha de descarga | Dimensiones |
|---|---|---|---|---|---|---|
| `web/public/hero/compuesto-{800,1600,2400}.{avif,webp}` | NASA GIBS, capa VIIRS_Black_Marble (compuesto 2016), 84 teselas WMTS EPSG:3857 nivel 6, recortadas a los 48 estados | https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png | NASA (ESDIS / GIBS) | Datos de misiones de la NASA: sin restricciones (CC0) salvo indicación; agradecimiento pedido por GIBS en el pie de la portada | 2026-11-28 | 2663×1474 (recorte) |

Encima de las luces se dibujan la red de gasoductos (EIA, vía HIFLD/DHS), los oleoductos de crudo (EIA) y el
Henry Hub, con los mismos archivos que usa el resto del sitio. Los pulsos animados son ilustrativos.

## «Del pozo al surtidor»

Todas son **imágenes ilustrativas**: no muestran el lugar exacto de ningún dato. Ninguna fue generada por IA.
Se bajaron de Wikimedia Commons verificando la licencia de cada archivo en su página y se optimizaron con
`scripts/optimizar_imagenes_historia.py` (AVIF y WebP en 960, 1600 y 2560 px). Cuando el original supera
los 3840 px se descargó la versión de 3840 px que ofrece Commons. Las imágenes CC BY-SA se publican
redimensionadas y recortadas por el navegador bajo la misma licencia.

| Archivo (web/public/historia/) | Fuente | URL | Autor | Licencia | Fecha de descarga | Dimensiones del original |
|---|---|---|---|---|---|---|
| `1-pozo-{960,1600,2560}.{avif,webp}` | Wikimedia Commons: Oil pumpjack in the Permian Basin.jpg | https://commons.wikimedia.org/wiki/File:Oil_pumpjack_in_the_Permian_Basin.jpg | Quintin Soloviev | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | 2026-11-28 | 12288×8192 |
| `2-oleoducto-{960,1600,2560}.{avif,webp}` | Wikimedia Commons: Trans-Alaska Pipeline (50833330231).jpg | https://commons.wikimedia.org/wiki/File:Trans-Alaska_Pipeline_(50833330231).jpg | BLM Alaska | Public domain | 2026-11-28 | 2880×1880 |
| `3-refineria-{960,1600,2560}.{avif,webp}` | Wikimedia Commons: Oil refinery in Houston 2018a.jpg | https://commons.wikimedia.org/wiki/File:Oil_refinery_in_Houston_2018a.jpg | Antony-22 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 2026-11-28 | 4608×3456 |
| `4-puerto-{960,1600,2560}.{avif,webp}` | Wikimedia Commons: Crude Oil Tanker in Port Arthur, Texas.jpg | https://commons.wikimedia.org/wiki/File:Crude_Oil_Tanker_in_Port_Arthur,_Texas.jpg | Quintin Soloviev | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | 2026-11-28 | 3840×2790 |
| `5-surtidor-{960,1600,2560}.{avif,webp}` | Wikimedia Commons: Gas Pump Handle - Fueling Station (34825559585).jpg | https://commons.wikimedia.org/wiki/File:Gas_Pump_Handle_-_Fueling_Station_(34825559585).jpg | Tony Webster from Minneapolis, Minnesota, United States | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | 2026-11-28 | 3939×2894 |

## Otras imágenes del sitio

| Archivo | Fuente | URL | Autor | Licencia |
|---|---|---|---|---|
| Luces nocturnas en el Mapa gas (teselas) | NASA GIBS, capa VIIRS_Black_Marble (2016) | https://gibs.earthdata.nasa.gov/ | NASA (ESDIS) | Datos de misiones de la NASA: CC0 salvo indicación; se agradece a GIBS según su guía |
| Foto aérea en Planta 3D (teselas) | USGS The National Map, USGSImageryOnly (USDA NAIP) | https://basemap.nationalmap.gov/ | USGS / USDA | Dominio público |
