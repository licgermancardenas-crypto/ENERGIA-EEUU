# Modelo de datos

Dos partes:

1. **Gold**: el modelo estrella que arma el pipeline (`data/gold/pulso.duckdb` y Parquet). Lo usan el tablero web y Power BI.
2. **Archivos de las páginas nuevas**: JSON que generan los scripts de `scripts/`. No son relacionales: cada uno es el contrato de datos de una página.

Las cantidades de filas son las de la corrida del 29/11/2026 y cambian con cada actualización.

## 1. Gold: modelo estrella

```mermaid
erDiagram
    dim_fecha ||--o{ fact_precios_diarios : "fecha_key"
    dim_fecha ||--o{ fact_precios_mensuales : "fecha_key"
    dim_fecha ||--o{ fact_precio_surtidor_semanal : "fecha_key"
    dim_fecha ||--o{ fact_inventarios_semanales : "fecha_key"
    dim_fecha ||--o{ fact_almacenamiento_gas_semanal : "fecha_key"
    dim_fecha ||--o{ fact_consumo_gas_mensual : "fecha_key"
    dim_fecha ||--o{ fact_produccion_mensual : "fecha_key"

    dim_serie ||--o{ fact_precios_diarios : "serie_key"
    dim_serie ||--o{ fact_precios_mensuales : "serie_key"
    dim_serie ||--o{ fact_precio_surtidor_semanal : "serie_key"
    dim_serie ||--o{ fact_inventarios_semanales : "serie_key"
    dim_serie ||--o{ fact_almacenamiento_gas_semanal : "serie_key"
    dim_serie ||--o{ fact_consumo_gas_mensual : "serie_key"
    dim_serie ||--o{ fact_produccion_mensual : "serie_key"
    dim_serie ||--|| fact_ultimo_dato : "serie_key"

    dim_region ||--o{ dim_serie : "region_key"
    dim_region ||--o{ fact_precios_diarios : "region_key"
    dim_region ||--o{ fact_almacenamiento_gas_semanal : "region_key"

    dim_fecha {
        INTEGER fecha_key PK "AAAAMMDD"
        DATE fecha
        SMALLINT anio
        TINYINT trimestre
        TINYINT mes
        VARCHAR nombre_mes
        VARCHAR anio_mes
        TINYINT semana_iso
        TINYINT dia_semana
        VARCHAR nombre_dia
        BOOLEAN es_fin_de_semana
    }
    dim_serie {
        VARCHAR serie_key PK "código EIA + _D/_W/_M"
        VARCHAR serie_eia
        VARCHAR nombre
        VARCHAR descripcion_eia
        VARCHAR unidad
        VARCHAR frecuencia
        VARCHAR dataset
        VARCHAR sector "petroleo | gas"
        VARCHAR categoria
        VARCHAR tabla_gold "tabla de hechos donde están sus valores"
        VARCHAR region_key FK
        BIGINT orden
    }
    dim_region {
        VARCHAR region_key PK "NUS, R31..R35, R48, RGC, YCUOK, ZEU"
        VARCHAR nombre
        VARCHAR tipo "pais | region_almacenamiento | agregado | hub_precio"
    }
    fact_precios_diarios {
        INTEGER fecha_key FK
        DATE fecha
        VARCHAR serie_key FK
        VARCHAR region_key FK
        DOUBLE valor
    }
    fact_precios_mensuales {
        INTEGER fecha_key FK
        VARCHAR serie_key FK
        VARCHAR region_key FK
        DOUBLE valor
    }
    fact_precio_surtidor_semanal {
        INTEGER fecha_key FK
        VARCHAR serie_key FK
        VARCHAR region_key FK
        DOUBLE valor
    }
    fact_inventarios_semanales {
        INTEGER fecha_key FK
        VARCHAR serie_key FK
        VARCHAR region_key FK
        DOUBLE valor
    }
    fact_almacenamiento_gas_semanal {
        INTEGER fecha_key FK
        VARCHAR serie_key FK
        VARCHAR region_key FK
        DOUBLE valor
    }
    fact_consumo_gas_mensual {
        INTEGER fecha_key FK
        VARCHAR serie_key FK
        VARCHAR region_key FK
        DOUBLE valor
    }
    fact_produccion_mensual {
        INTEGER fecha_key FK
        VARCHAR serie_key FK
        VARCHAR region_key FK
        DOUBLE valor
    }
    fact_ultimo_dato {
        VARCHAR serie_key PK, FK
        INTEGER fecha_key FK
        VARCHAR region_key FK
        DOUBLE valor
        DATE fecha_anterior
        DOUBLE valor_anterior
        DOUBLE variacion_abs
        DOUBLE variacion_pct
    }
```

Para no recargar el diagrama, solo `fact_precios_diarios` y `fact_almacenamiento_gas_semanal` muestran su relación con `dim_region`. Las otras cinco tablas de hechos y `fact_ultimo_dato` también tienen `region_key` y se relacionan igual. Todas las tablas de hechos tienen además la columna `fecha` (fecha real del período) junto a `fecha_key`.

| Tabla | Grano | Filas | Contenido |
|---|---|---:|---|
| `dim_fecha` | día, sin huecos (2010-01-01 al último dato) | 6.172 | Calendario; *date table* en Power BI |
| `dim_serie` | serie × frecuencia | 30 | 30 series de 11 datasets, con nombre, unidad, sector y tabla de hechos |
| `dim_region` | región | 10 | EE. UU., 5 regiones de almacenamiento, Lower 48 y 3 hubs de precio |
| `fact_precios_diarios` | serie × día hábil | 2.931 | WTI, Brent, Henry Hub |
| `fact_precios_mensuales` | serie × mes | 606 | WTI, Brent y Henry Hub mensuales |
| `fact_precio_surtidor_semanal` | serie × semana | 816 | Gasolinas y diésel |
| `fact_inventarios_semanales` | serie × semana | 1.433 | Crudo comercial, SPR, gasolina, destilados, uso de refinerías |
| `fact_almacenamiento_gas_semanal` | serie × semana | 1.218 | 5 regiones y Lower 48 |
| `fact_consumo_gas_mensual` | serie × mes | 1.200 | 5 sectores y el total |
| `fact_produccion_mensual` | serie × mes | 600 | Crudo, gas seco y gas comercializado |
| `fact_ultimo_dato` | serie | 30 | Último valor, el anterior y la variación |

**Claves e integridad:** cada tabla de hechos es única por `(serie_key, fecha_key)`. El pipeline valida antes de publicar Gold que no haya claves repetidas, que toda clave foránea exista en su dimensión y que los conteos concilien con Silver. Si algo falla, queda el Gold anterior.

### Tablas auxiliares (sin relación formal)

| Tabla | Grano | Para qué | Cómo se vincula |
|---|---|---|---|
| `frescura` | dataset | Atraso de cada fuente contra su tolerancia (página Calidad) | `dataset` = `dim_serie.dataset` |
| `auditoria_revisiones` | serie × período revisado | Valores que la EIA revisó después de cargados (Silver no los pisa) | `serie` = `dim_serie.serie_eia` |
| `analisis_rezago` | escenario × rezago (0 a 12 meses) | Correlación precio → producción (página Rezago) | Independiente |

### Capas anteriores

- **Bronze:** JSON crudos de la API, un archivo por corrida y dataset (`data/bronze/<dataset>/`). Nunca se pisan.
- **Silver:** Parquet particionado por año y mes, clave natural `(dataset, serie, periodo)`, inserción sin duplicados.
- Bronze y Silver persisten en la rama `data-store`.

## 2. Archivos de las páginas nuevas (fuera de Gold)

Los generan los scripts de `scripts/` y se publican en `web/public/data/`. Cada uno trae fuente, unidad y fecha de descarga, y tiene un test de coherencia en `web/src/lib/__tests__/`.

```mermaid
flowchart LR
    API[("API v2 de la EIA")]
    CEN[("U.S. Census")]
    NE[("Natural Earth")]
    API -->|petroleum/crd/crpdn| SH["petroleo/shale.json<br/>meses × estado"]
    API -->|natural-gas/stor/wkly| BA["bateria.json<br/>semanas × región"]
    API -->|natural-gas/move/poe2| GN["gnl/flujos.json<br/>terminal × país × año"]
    NE --> GM["gnl/mundo.json<br/>países"]
    API -->|petroleum/move/pipe, tb, rail, ptb| TR["transporte.json<br/>origen × destino × medio × mes"]
    CEN -->|Gazetteer 2024| CI["ciudades.json<br/>localidad"]
    SH --> P1["/shale"]
    BA --> P2["/bateria"]
    GN --> P3["/gnl"]
    GM --> P3
    TR --> P4["/transporte"]
    CI --> P5["/distribucion"]
```

| Archivo | Grano | Claves | Valores | Control |
|---|---|---|---|---|
| `petroleo/shale.json` | mes × estado (+ Golfo offshore y total) | `meses[i]`, sigla de estado | miles de barriles por día | Estados + offshore a menos de 2 % del total |
| `bateria.json` | semana × región | `semanas[i]`, `R31`–`R35`, `R48` | Bcf | Regiones = Lower 48 (±3 Bcf) |
| `gnl/flujos.json` | terminal × país × año | `t` (terminal), `p` (ISO-3) | MMcf | Arcos = total de EE. UU. (±0,01 %) |
| `transporte.json` | origen × destino × medio × mes | `o`, `d` (`R10`–`R50`), `modo` | miles de barriles en el mes | Medios = total combinado de la EIA |
| `ciudades.json` | localidad | nombre + sigla de estado | lat, lon | Estados y coordenadas válidos |

Las capas geoespaciales (gasoductos, oleoductos, terminales, refinerías, puertos y otras) están descriptas en `docs/geoespacial.md` y `docs/mapa-petroleo.md`.
