# Diagramas

Cinco diagramas de ShopCart hechos con [ARchify](https://github.com/tt-a1i/archify). Cada uno tiene tres archivos: la imagen (`.svg`, sigue el tema claro u oscuro del sistema), un visor interactivo (`.html`) y su fuente (`fuentes/*.json`), que es lo único que se edita a mano.

| Diagrama | Qué muestra | Imagen | Visor |
| :--- | :--- | :--- | :--- |
| Arquitectura | Contenedores de Docker Compose, túnel de Cloudflare y qué se comunica con qué | [SVG](arquitectura.svg) | [HTML](arquitectura.html) |
| Capas del backend | El recorrido de «cancelar pedido» desde el endpoint hasta el stored procedure, y cómo conviven los módulos sin migrar | [SVG](backend-capas.svg) | [HTML](backend-capas.html) |
| Checkout y pago | Reserva de existencia, pago idempotente y las respuestas cuando algo falla | [SVG](checkout-pago.svg) | [HTML](checkout-pago.html) |
| Autenticación y sesiones | Login, revocación, rotación del refresh token, cierre de sesión y caída de Redis | [SVG](autenticacion.svg) | [HTML](autenticacion.html) |
| Base de datos | Las 30 tablas con sus columnas, llaves y relaciones, por módulo | [SVG](base-de-datos.svg) | [HTML](base-de-datos.html) |

La base de datos tiene además un diagrama en PlantUML, en [Database/README.md](../Database/README.md#diagrama-entidad-relación), con lo que este no dibuja: los `CHECK`, los `UNIQUE` de varias columnas y los índices filtrados.

## Abrir los visores

GitHub muestra el código de los `.html`, no la página. Hay que descargar el archivo (o clonar el repositorio) y abrirlo en el navegador; no necesita servidor ni conexión.

## Regenerarlos

Hace falta Node.js, un Chrome o Chromium y la versión 3.4.0 de ARchify, que no se instala en el proyecto:

```bash
git clone --depth 1 --branch v3.4.0 https://github.com/tt-a1i/archify.git /tmp/archify
export ARCHIFY=/tmp/archify/archify/bin
export ARCHIFY_CHROME=/usr/bin/google-chrome   # ruta del navegador
```

Desde `diagramas/`, después de editar el JSON:

```bash
# 1. Valida la fuente, genera el visor y lo revisa en el navegador
node $ARCHIFY/archify.mjs finalize architecture fuentes/arquitectura.json arquitectura.html --out-dir /tmp/revision
# 2. Exporta la imagen
node $ARCHIFY/export-svg.mjs arquitectura.html arquitectura.svg auto
```

El primer argumento de `finalize` es el tipo de diagrama:

| Tipo | Diagramas |
| :--- | :--- |
| `architecture` | `arquitectura`, `backend-capas` |
| `sequence` | `checkout-pago`, `autenticacion` |
| `erd` | `base-de-datos`, con `--quality standard` al final |

`finalize` deja junto al visor un recibo `*.delivery.json`: bórralo antes del commit. Con la misma fuente y la misma versión, el resultado es idéntico byte a byte.
