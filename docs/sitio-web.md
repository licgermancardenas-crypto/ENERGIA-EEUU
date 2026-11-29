# Sitio web, página por página

Sitio: <https://energia-eeuu.vercel.app> · código: `web/` (Next.js con export estático, en Vercel).

Reglas que cumplen todas las páginas:

- Cada cifra lleva unidad, fecha del dato y fuente.
- No se estima ni se completa nada: si falta un dato, se muestra el hueco.
- Las animaciones que no son medición (pulsos, trazos que avanzan) se rotulan como **ilustrativas**.
- Con `prefers-reduced-motion` no hay animaciones.
- Cada serie nueva tiene un test de coherencia en `web/src/lib/__tests__/`.

## Páginas

| Ruta | Qué muestra | Datos | Notas |
|---|---|---|---|
| `/` | Portada: EE. UU. de noche con gasoductos, oleoductos y el Henry Hub; 4 KPIs; "La semana en 30 segundos"; WTI de 12 meses; acceso a la historia | Pipeline (Gold) · imagen de `scripts/preparar_hero_luces.py` · pulsos de `app/data/hero.json` | El latido del Henry Hub depende del desvío del precio contra su promedio de 12 meses (2,4 s cerca del promedio, hasta 0,8 s con 50 % o más) |
| `/historia` | "Del pozo al surtidor": 5 etapas con foto, mapa y el último dato de cada una; modo presentación | Pipeline y capas del mapa de petróleo · fotos de Wikimedia Commons (`IMAGE_CREDITS.md`) | Los textos son HTML del servidor; el lienzo (fotos, mapa, cifra) se carga recién cerca de la sección |
| `/resumen`, `/petroleo`, `/gas`, `/rezago`, `/calidad`, `/analisis` | Tablero en estilo Power BI | Pipeline (Gold) y capas geoespaciales | `/calidad` lista también las capas externas y las series de los scripts |
| `/mapa` | Red de gas con pulsos, flujos entre estados, almacenamiento, hubs, GNL, refinerías y luces nocturnas | Capas de la EIA (HIFLD) y pipeline | Ver `docs/mapa.md` |
| `/petroleo-red` | Oleoductos, poliductos, Cushing, refinerías, terminales, puertos, plays y plataformas | `scripts/preparar_mapa_petroleo.py` | Ver `docs/mapa-petroleo.md` |
| `/shale` | Timelapse de la producción de crudo por estado, 2005 a hoy | `scripts/preparar_shale.py` (`petroleum/crd/crpdn`) | Estados + Golfo offshore quedan entre 0,2 % y 1,4 % por debajo del total: la EIA no asigna esas zonas a ningún estado |
| `/bateria` | Gas almacenado por región semana a semana desde 2015, y el último año contra el rango de los 5 anteriores | `scripts/preparar_bateria.py` (`natural-gas/stor/wkly`) | Nivel de cada tanque = % del máximo semanal desde 2015 (la EIA no publica una capacidad útil como 100 %). El rango de 5 años lo calcula el sitio |
| `/gnl` | Globo con las exportaciones de GNL por terminal y país, 2016 a 2025 | `scripts/preparar_gnl.py` (`natural-gas/move/poe2`) y Natural Earth | Se excluyen las filas de total por terminal (`-Z00`), que duplicaban el volumen. Faltante de filas de la EIA en 2019–2022 = "terminal no informada" |
| `/transporte` | Crudo y productos refinados entre las 5 regiones por ducto, barco y tren, desde 2010 | `scripts/preparar_transporte.py` (`petroleum/move/pipe`, `tb`, `rail`, `ptb`) | Solo regiones principales (las subregiones contarían dos veces). Tren de productos = total combinado − ducto − barco |
| `/distribucion` | 1.464 terminales de distribución, buscador por ciudad y foto aérea de la terminal más cercana | Capa EIA-815 (versión 06/2023), `scripts/preparar_ciudades.py` (Census Gazetteer 2024), foto aérea del USGS | Son cercanías en el mapa, no quién abastece a cada ciudad. El USGS publica fotos hasta el nivel 16: "Cerca" las amplía |
| `/planta` | Planta isométrica 3D y foto aérea de las refinerías | Ver `docs/planta-3d.md` y `docs/refineria-foto.md` | |

## Imágenes para compartir

Cada página principal tiene su vista previa de 1200 × 630, generada en la build con datos que la página ya publica: `/og-semana.png` (portada), `/og-shale.png`, `/og-bateria.png`, `/og-gnl.png`, `/og-transporte.png` y `/og-distribucion.png`. Se sirven como archivos `.png` porque Vercel entrega como `application/octet-stream`, y además redirige, una imagen sin extensión.

## Actualización

La Action diaria corre el pipeline, después los scripts de series largas (`preparar_shale`, `preparar_bateria`, `preparar_gnl` y `preparar_transporte`), los tests y la build. Si un script falla o sus datos no pasan los controles, se conservan los anteriores. Las localidades del Census, las imágenes y el mapa nocturno del hero no cambian a diario: se regeneran a mano con su script.

## Rendimiento

- La portada no carga la historia ni Recharts al abrir: la historia tiene su página y el gráfico del WTI se baja cuando entra en pantalla.
- El hero es una imagen estática con una miniatura en el HTML (nunca hay pantalla vacía) y un `canvas` liviano para los pulsos, que arranca después de la carga y solo en escritorio.
- El parallax del hero quedó apagado (`web/src/lib/flags.ts`) porque sumaba trabajo de pintado.
