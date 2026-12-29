# Estructura de ShopCart por versión

La aplicación tiene dos versiones de su estructura. La base de datos, la API y el frontend son los mismos en ambas; lo que cambia es cómo se organiza el código del backend.

| Versión | Backend | Estado | Código |
| :--- | :--- | :--- | :--- |
| [Versión 1](#versión-1-módulos-por-capas) | 16 módulos, cada uno dividido en capas | Completa | Rama `main` |
| [Versión 2](#versión-2-slices-con-puertos-y-adaptadores) | Un slice por caso de uso, con puertos y adaptadores | En migración: 2 módulos migrados y 14 pendientes al 26 de diciembre de 2026 | Rama `develop` |

Cada versión tiene además su manual y su teoría:

| Versión | Cómo se trabaja con ella | Conceptos en los que se basa |
| :--- | :--- | :--- |
| 1 | [docs/manual-tecnico/v1](docs/manual-tecnico/v1/README.md) | [docs/marco-teorico/v1](docs/marco-teorico/v1/README.md) |
| 2 | [docs/manual-tecnico/v2](docs/manual-tecnico/v2/README.md) | [docs/marco-teorico/v2](docs/marco-teorico/v2/README.md) |

El [manual de usuario](docs/manual-usuario/README.md) es uno solo, porque las pantallas son iguales en las dos.

**Contenido**

1. [Versión 1: módulos por capas](#versión-1-módulos-por-capas)
   - [Repositorio](#repositorio)
   - [Capas del backend](#capas-del-backend)
   - [Módulos del backend](#módulos-del-backend)
   - [Frontend](#frontend)
   - [Scripts de la base de datos](#scripts-de-la-base-de-datos)
   - [Dónde va cada cosa](#dónde-va-cada-cosa)
2. [Versión 2: slices con puertos y adaptadores](#versión-2-slices-con-puertos-y-adaptadores)
   - [Qué cambia respecto a la versión 1](#qué-cambia-respecto-a-la-versión-1)
   - [Dónde va cada cosa en un slice](#dónde-va-cada-cosa-en-un-slice)
3. [Igual en las dos versiones](#igual-en-las-dos-versiones)
4. [Visores interactivos y cómo regenerar los diagramas](#visores-interactivos-y-cómo-regenerar-los-diagramas)

---

## Versión 1: módulos por capas

### Repositorio

Backend, frontend y base de datos son tres carpetas independientes, cada una con su README. `docker-compose.yml` las levanta juntas.

[![Árbol del repositorio con Backend, Frontend, Database, diagramas, docs con el manual de usuario, el manual técnico y el marco teórico, Docker Compose, CI y túnel](diagramas/v1/repositorio.svg)](diagramas/v1/repositorio.svg)

### Capas del backend

Todos los módulos resuelven una petición con el mismo recorrido. El diagrama usa «cancelar pedido» como ejemplo.

[![Recorrido de cancelar un pedido: rutas, middlewares, controlador, servicio, repositorio, executeSp y stored procedure](diagramas/v1/backend-capas.svg)](diagramas/v1/backend-capas.svg)

- El servicio contiene las reglas de negocio y no conoce Express ni SQL. La transacción y los bloqueos están en el stored procedure.
- `executeSp` es el único acceso a la base. Si el stored procedure lanza un `THROW 50xxx`, `sqlErrorMapper` lo convierte en un error con código, y `errorHandler` responde con su estado HTTP.
- El job de reservas entra directamente por un servicio (`inventario.service`), sin pasar por HTTP.

La responsabilidad de cada capa y lo que no debe hacer están en [Backend/README.md](Backend/README.md#responsabilidad-de-cada-capa).

### Módulos del backend

Trece de los 16 módulos no dependen de ningún otro ni son usados por otro. La excepción es `auth`, del que dependen `perfil` y `usuarios`.

[![Los 16 módulos agrupados por área, con sus endpoints, stored procedures y dependencias](diagramas/v1/backend-modulos.svg)](diagramas/v1/backend-modulos.svg)

Hay dos detalles que conviene conocer antes de mover código:

- **Código común que depende de un módulo:** `middlewares/authenticate.ts` y `shared/eventos/stream.ts` importan de `modules/auth` para comprobar tokens y revocaciones. La versión 2 invierte esa dependencia.
- **Relación que no se ve en los imports:** pedidos, checkout, catálogo y configuración invalidan la caché de reportes, porque sus cambios alteran los resultados.

| Módulo | Ruta bajo `/api` | Endpoints | SP | Qué resuelve |
| :--- | :--- | ---: | ---: | :--- |
| `auth` | `/auth` | 8 | 4 | Registro, login, sesiones y contraseña |
| `perfil` | `/perfil` | 3 | 3 | Datos y contraseña del propio usuario |
| `usuarios` | `/usuarios` | 6 | 4 | Gestión de usuarios |
| `catalogo` | `/catalogo`, `/metodos-envio`, `/categorias`, `/productos`, `/variantes`, `/atributos` | 27 | 26 | Catálogo público y su gestión, con imágenes |
| `sucursales` | `/catalogo/sucursales`, `/sucursales` | 7 | 7 | Sucursales de retiro |
| `inventario` | `/inventario` | 5 | 6 | Existencias, kardex y ajustes |
| `carrito` | `/carrito` | 8 | 8 | Carrito de cliente e invitado, cupón aplicado |
| `cupones` | `/cupones` | 7 | 7 | Gestión de cupones |
| `checkout` | `/checkout` | 4 | 4 | Reserva de existencia y pago |
| `pedidos` | `/pedidos` | 9 | 8 | Ciclo de vida, cancelación y devoluciones |
| `direcciones` | `/direcciones` | 5 | 5 | Direcciones de entrega del cliente |
| `tarjetas` | `/tarjetas` | 4 | 4 | Tarjetas guardadas del cliente |
| `reportes` | `/reportes` | 6 | 5 | Dashboard y reportes de ventas |
| `bitacora` | `/bitacora` | 2 | 2 | Consulta de la bitácora |
| `configuracion` | `/configuracion` | 2 | 2 | Parámetros del sistema |
| `sistema` | `/health` | 1 | 1 | Estado del servicio |

La columna SP cuenta los stored procedures que llama cada módulo. La base tiene 103: los ocho que no llama ningún módulo los usan otros stored procedures. `SP_Usuarios_CambiarContrasena` cuenta dos veces, porque lo llaman `auth` y `perfil`. El detalle de cada endpoint está en [Backend/API.md](Backend/API.md).

### Frontend

Las páginas presentan con componentes y leen datos con hooks. Solo `services/` habla con la API.

[![Carpetas de src del frontend y sus dependencias: router, templates, pages, components, hooks, services y auth](diagramas/v1/frontend.svg)](diagramas/v1/frontend.svg)

- `components/` sigue diseño atómico: los organismos usan moléculas y átomos, nunca al revés.
- `services/http.ts` agrega el token a cada petición y, ante un 401, lo renueva una sola vez para todas las peticiones en curso.
- `types/`, `utils/` y `config/` no aparecen en el diagrama porque los usan casi todas las carpetas. `data/` solo la usa `utils/`.
- **Excepciones:** `AuthProvider`, las páginas de registro y contraseña y `ReportesPage` llaman a `services/api` sin pasar por un hook. Algunos organismos, como `KardexTable` o `CartButton`, leen sus datos con `hooks/queries`.

El contenido de cada carpeta está en [Frontend/README.md](Frontend/README.md#estructura).

### Scripts de la base de datos

`docker-init.sh` decide qué ejecutar según si la base ya existe.

[![Qué scripts ejecuta docker-init.sh en una base nueva y en una existente](diagramas/v1/scripts-sql.svg)](diagramas/v1/scripts-sql.svg)

- Una base nueva ejecuta los 21 scripts en orden. Una existente conserva sus datos y solo ejecuta los de número 100 o mayor.
- Con `DB_RESET=true` la base se elimina y se crea de nuevo, así que se pierden los datos.

El contenido de cada script está en [Database/README.md](Database/README.md#estructura-de-la-carpeta).

### Dónde va cada cosa

Las rutas del backend son las de la versión 1. Los cambios de esquema y las pantallas se hacen igual en las dos; lo que cambia está en [Dónde va cada cosa en un slice](#dónde-va-cada-cosa-en-un-slice).

| Cambio | Archivos que se tocan, en orden |
| :--- | :--- |
| Endpoint nuevo en un módulo | Stored procedure en `Database/scripts/` → `schemas`, `types`, `repository`, `service`, `controller` y `routes` del módulo → `Backend/API.md` y `src/docs/openapi.yaml` → pruebas en `Backend/tests/` |
| Módulo nuevo | Lo anterior, en `src/modules/<módulo>/`, más su router en `src/app.ts` |
| Error de negocio nuevo | `THROW 50xxx` en el stored procedure → `src/shared/errors/codigos.ts` → [Backend/API.md §4](Backend/API.md#4-catálogo-de-códigos-de-error) |
| Cambio de esquema | Script nuevo e idempotente, con número 100 o mayor → caso en `Database/pruebas/integridad.sql` → `Database/script.sql` → `Database/README.md` |
| Pantalla nueva | `types/` → `services/api/` → `hooks/queries/` → `components/` → `pages/` → `router.tsx` → `config/navigation.ts`, si va en el menú |

---

## Versión 2: slices con puertos y adaptadores

Cada caso de uso tiene su propia carpeta con el endpoint, la lógica y su acceso a la base. El caso de uso depende de interfaces (puertos), y los adaptadores que las implementan se conectan al arrancar.

[![Capas del backend en la versión 2: endpoint, caso de uso, puertos, adaptadores y stored procedure](diagramas/v2/backend-capas.svg)](diagramas/v2/backend-capas.svg)

El diagrama muestra la migración a medias: `sistema` y `pedidos` ya son slices, y los otros 14 módulos conservan las capas de la versión 1. Las rutas y los conteos corresponden a `develop`, no a `main`.

### Qué cambia respecto a la versión 1

| Aspecto | Versión 1 | Versión 2 |
| :--- | :--- | :--- |
| Unidad de organización | Módulo: `modules/pedidos/` con un archivo por capa | Caso de uso: `features/pedidos/cancelar-pedido/` |
| Archivos de «cancelar pedido» | `pedidos.routes.ts`, `.schemas.ts`, `.controller.ts`, `.service.ts` y `.repository.ts`, compartidos con los demás endpoints de pedidos | `cancelarPedido.endpoint.ts`, `.schema.ts`, `.caso.ts` y `.sp.ts`, solo para ese caso |
| De qué depende la lógica | Del repositorio y de la caché, importados directamente | De interfaces: las del caso y las de `nucleo/puertos/` |
| Quién conecta las piezas | Los `import` de cada archivo | `contenedor.ts` y el `*.modulo.ts` de cada feature |
| Código común | `config/`, `db/`, `middlewares/` y `shared/` | `nucleo/` (sin dependencias técnicas), `infraestructura/` (SQL Server, Redis, correo, archivos, tokens) y `http/` |
| `authenticate` | Importa de `modules/auth` | Recibe sus puertos al construirse |
| Cómo se cuida la regla de dependencias | Por convención | Con una prueba: `tests/unit/arquitectura.test.ts` |

### Dónde va cada cosa en un slice

| Cambio | Archivos que se tocan, en orden |
| :--- | :--- |
| Caso de uso nuevo en una feature migrada | Stored procedure en `Database/scripts/` → `<caso>.sp.ts`, `<caso>.caso.ts`, `<caso>.schema.ts` y `<caso>.endpoint.ts` en `features/<feature>/<caso>/` → `<feature>.modulo.ts` → `Backend/API.md` y `src/docs/openapi.yaml` → pruebas en `Backend/tests/` |
| Feature nueva | Lo anterior, más su `<feature>.modulo.ts`, `src/contenedor.ts` y `src/app.ts` |
| Endpoint en un módulo sin migrar | Los mismos archivos que en la versión 1, dentro de `src/modules/<módulo>/` |
| Error de negocio nuevo | `THROW 50xxx` en el stored procedure → `src/nucleo/errores/codigos.ts` → [Backend/API.md §4](Backend/API.md#4-catálogo-de-códigos-de-error) |

En `develop`, [Backend/README.md](Backend/README.md#estructura-del-proyecto) tiene la plantilla completa de un slice y lo que cada capa no puede importar.

---

## Igual en las dos versiones

Estos cuatro diagramas se hicieron con la versión 2 y se comprobaron también contra el código de `main`: tablas, stored procedures, servicios, puertos, rutas y códigos de error coinciden.

### Arquitectura general

nginx sirve la aplicación y reenvía `/api` al backend. El backend solo tiene permiso `EXECUTE` sobre la base, y Redis no guarda datos de negocio.

[![Arquitectura de ShopCart: navegador, túnel de Cloudflare, nginx, API, SQL Server, Redis, correo e imágenes](diagramas/v2/arquitectura.svg)](diagramas/v2/arquitectura.svg)

### Checkout y pago

Iniciar el checkout reserva la existencia 15 minutos. El pago crea el pedido en una sola transacción, y repetirlo con la misma `Idempotency-Key` devuelve el mismo pedido.

[![Secuencia del checkout: reserva de existencia, pago idempotente y respuestas de error](diagramas/v2/checkout-pago.svg)](diagramas/v2/checkout-pago.svg)

### Autenticación y sesiones

Las sesiones viven en Redis, por lo que cerrar sesión tiene efecto inmediato. Si Redis no responde, la API contesta 503 en lugar de aceptar un token sin comprobarlo.

[![Secuencia de autenticación: login, uso de la API, rotación del refresh token, reutilización, cierre de sesión y caída de Redis](diagramas/v2/autenticacion.svg)](diagramas/v2/autenticacion.svg)

### Base de datos

Las 30 tablas con sus columnas, llaves y relaciones. La imagen abre el SVG a tamaño completo. El diagrama de [Database/README.md](Database/README.md#diagrama-entidad-relación) agrega los `CHECK`, los `UNIQUE` de varias columnas y los índices filtrados.

[![Diagrama entidad-relación de ShopCart: 30 tablas agrupadas por módulo](diagramas/v2/base-de-datos.svg)](diagramas/v2/base-de-datos.svg)

---

## Visores interactivos y cómo regenerar los diagramas

Cada diagrama tiene tres archivos con el mismo nombre: la imagen (`.svg`), un visor interactivo (`.html`) y su fuente (`fuentes/*.json`), que es lo único que se edita a mano. GitHub no ejecuta los visores: hay que descargarlos y abrirlos en el navegador, sin servidor ni conexión.

| Versión | Visores |
| :--- | :--- |
| 1 | [repositorio](diagramas/v1/repositorio.html), [backend-capas](diagramas/v1/backend-capas.html), [backend-modulos](diagramas/v1/backend-modulos.html), [frontend](diagramas/v1/frontend.html), [scripts-sql](diagramas/v1/scripts-sql.html) |
| 2 | [backend-capas](diagramas/v2/backend-capas.html), [arquitectura](diagramas/v2/arquitectura.html), [checkout-pago](diagramas/v2/checkout-pago.html), [autenticacion](diagramas/v2/autenticacion.html), [base-de-datos](diagramas/v2/base-de-datos.html) |

Para regenerarlos hace falta Node.js, un Chrome o Chromium y [ARchify](https://github.com/tt-a1i/archify) 3.4.0, que no se instala en el proyecto:

```bash
git clone --depth 1 --branch v3.4.0 https://github.com/tt-a1i/archify.git /tmp/archify
export ARCHIFY=/tmp/archify/archify/bin
export ARCHIFY_CHROME=/usr/bin/google-chrome   # ruta del navegador
```

Desde `diagramas/v1/` o `diagramas/v2/`, después de editar el JSON:

```bash
# 1. Valida la fuente, genera el visor y lo revisa en el navegador
node $ARCHIFY/archify.mjs finalize architecture fuentes/backend-capas.json backend-capas.html --out-dir /tmp/revision
# 2. Exporta la imagen, que sigue el tema claro u oscuro del sistema
node $ARCHIFY/export-svg.mjs backend-capas.html backend-capas.svg auto
```

El primer argumento de `finalize` es el tipo de diagrama:

| Tipo | Diagramas |
| :--- | :--- |
| `architecture` | Todos los que no aparecen abajo |
| `tree` | `v1/repositorio` |
| `sequence` | `v2/checkout-pago`, `v2/autenticacion` |
| `erd` | `v2/base-de-datos`, con `--quality standard` al final |

`finalize` deja junto al visor un recibo `*.delivery.json`: bórralo antes del commit.
