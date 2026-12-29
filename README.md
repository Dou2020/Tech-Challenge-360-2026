# ShopCart

Plataforma web de ventas con catálogo, carrito de compras, cupones, checkout, gestión de pedidos, inventario con kardex, reportes y bitácora. Proyecto del **Tech Challenge 360** (Grupo Pentandra).

## Ambiente en línea

El proyecto está desplegado y en funcionamiento, publicado con un túnel de Cloudflare (ver [Integración continua y despliegue](#integración-continua-y-despliegue)):

| Qué | URL |
| :--- | :--- |
| Aplicación web | <https://shopcart.dou2020.com/> |
| Documentación interactiva de la API (Swagger, permite probar los endpoints) | <https://api-shopcart.dou2020.com/api/docs/> |
| Estado del servicio y de sus conexiones a SQL Server y Redis | <https://shopcart.dou2020.com/api/health> |

Para iniciar sesión usa los usuarios de [Credenciales de prueba](#credenciales-de-prueba). En Swagger, `POST /auth/login` devuelve el access token; con el botón **Authorize** se envía en las demás peticiones.

## Contenido

1. [Stack](#stack)
2. [Arquitectura](#arquitectura) (detalle por versión en [ESTRUCTURA.md](ESTRUCTURA.md))
3. [Estructura del repositorio](#estructura-del-repositorio)
4. [Librerías](#librerías)
5. [Decisiones técnicas y supuestos](#decisiones-técnicas-y-supuestos)
6. [Ciclo de vida del pedido](#ciclo-de-vida-del-pedido)
7. [Inicializar y ejecutar el proyecto](#inicializar-y-ejecutar-el-proyecto)
8. [Backend](#backend) (detalle en [Backend/README.md](Backend/README.md))
9. [Frontend](#frontend) (detalle en [Frontend/README.md](Frontend/README.md))
10. [Base de datos](#base-de-datos) (detalle en [Database/README.md](Database/README.md))
11. [Documentación de la API](#documentación-de-la-api)

En [docs/](docs/README.md) hay tres documentos aparte:

- [Manual de usuario](docs/manual-usuario/README.md): cómo usar el sitio como cliente, operador o administrador, con capturas.
- [Manual técnico](docs/manual-tecnico/README.md): cómo instalar, configurar, operar, respaldar y mantener el sistema, con una sección por versión.
- [Marco teórico](docs/marco-teorico/README.md): los conceptos en los que se apoya, con sus fuentes y una sección por versión.

---

## Stack

| Capa | Tecnología |
| :--- | :--- |
| Base de datos | Microsoft SQL Server 2019 o superior |
| Backend | Node.js 24 LTS, TypeScript (modo `strict`), Express |
| Acceso a datos | Solo stored procedures, invocados con `mssql` y parámetros tipados |
| Validación | `zod` (body, query, params y variables de entorno) |
| Autenticación | Access token JWT de corta duración y refresh token con rotación en cookie `httpOnly` |
| Redis | Redis 7.4: sesiones, revocación de tokens, bloqueo de login, rate limiting y caché. No guarda datos de negocio |
| Frontend | React 18 o superior con TypeScript |

---

## Arquitectura

Cada imagen abre el SVG completo. Los visores interactivos y la explicación de cada diagrama están en [ESTRUCTURA.md](ESTRUCTURA.md).

### Vista general

nginx sirve la aplicación y reenvía `/api` al backend, así que el navegador usa un solo origen. El backend solo tiene permiso `EXECUTE` sobre la base, y Redis no guarda datos de negocio.

[![Arquitectura de ShopCart: navegador, túnel de Cloudflare, nginx, API, SQL Server, Redis, correo e imágenes](diagramas/v2/arquitectura.svg)](diagramas/v2/arquitectura.svg)

### Checkout y pago

Iniciar el checkout reserva la existencia 15 minutos. El pago crea el pedido en una sola transacción, y repetirlo con la misma `Idempotency-Key` devuelve el mismo pedido en lugar de cobrar otra vez.

[![Secuencia del checkout: reserva de existencia, pago idempotente y respuestas de error](diagramas/v2/checkout-pago.svg)](diagramas/v2/checkout-pago.svg)

### Autenticación y sesiones

Las sesiones viven en Redis, por lo que cerrar sesión o desactivar a un usuario tiene efecto inmediato. Reutilizar un refresh token ya rotado cierra la sesión completa, y si Redis no responde la API contesta 503 en lugar de aceptar un token sin comprobarlo.

[![Secuencia de autenticación: login, uso de la API, rotación del refresh token, reutilización, cierre de sesión y caída de Redis](diagramas/v2/autenticacion.svg)](diagramas/v2/autenticacion.svg)

Las capas del backend, por versión, están en [Backend](#backend), y las tablas en [Base de datos](#base-de-datos).

---

## Estructura del repositorio

```
ShopCart/
├── Backend/        # API REST en Node.js + TypeScript (Fase 1)
│   ├── README.md   # Librerías, ejecución local, arquitectura, Redis y pruebas
│   └── API.md      # Referencia de todos los endpoints
├── Database/       # Scripts SQL numerados, pruebas de integridad y docker-init.sh que los ejecuta
│   └── README.md   # Diseño de la base, cómo crearla y diagrama entidad-relación
├── Frontend/       # Aplicación React (Fase 2)
│   └── README.md   # Librerías, cómo ejecutarlo y estructura de carpetas
├── docker-compose.yml
├── .env.example    # Variables de docker compose
├── docs/
│   ├── manual-usuario/ # Cómo usar el sitio, un archivo por rol, con capturas
│   ├── manual-tecnico/ # Instalación, operación y mantenimiento; v1/ y v2/ explican el backend de cada versión
│   └── marco-teorico/  # Conceptos, glosario y referencias; v1/ y v2/ explican la arquitectura de cada versión
├── diagramas/      # Diagramas de cada versión: SVG, visor HTML y fuente JSON
├── ESTRUCTURA.md   # Estructura del proyecto por versión, con diagramas
└── README.md
```

[![Árbol del repositorio con Backend, Frontend, Database, diagramas, docs con el manual de usuario, el manual técnico y el marco teórico, Docker Compose, CI y túnel](diagramas/v1/repositorio.svg)](diagramas/v1/repositorio.svg)

En [ESTRUCTURA.md](ESTRUCTURA.md#dónde-va-cada-cosa) está qué archivos se tocan para agregar un endpoint, una pantalla o un cambio de esquema.

---

## Librerías

Cada parte documenta sus librerías con la versión elegida y el motivo de cada una:

- [Backend](Backend/README.md#librerías): producción, desarrollo y pruebas
- [Frontend](Frontend/README.md#librerías): aplicación, build y pruebas

---

## Decisiones técnicas y supuestos

El enunciado deja varios puntos abiertos. Este es el resumen de las decisiones principales; el detalle de cada una está en el enlace.

| Tema | Decisión | Detalle |
| :--- | :--- | :--- |
| Acceso a datos | El backend no tiene SQL: solo ejecuta stored procedures con parámetros tipados, también para leer. El login de la aplicación solo tiene permiso `EXECUTE`, así que la base rechaza cualquier consulta directa | [Resumen de la base](Database/README.md#resumen) |
| Reglas críticas | Se validan dos veces: el SP valida y responde con un código de negocio, y la base las protege con `CHECK`, `UNIQUE`, llaves foráneas compuestas y triggers | [Reglas de integridad](Database/README.md#reglas-de-integridad-en-la-base) |
| Sobreventa | Al iniciar el checkout se reserva la existencia por 15 minutos. Los SPs bloquean las variantes siempre en el mismo orden, y un proceso libera cada minuto las reservas vencidas | [Patrón de los SPs que escriben](Database/README.md#patrón-de-los-stored-procedures-que-escriben) |
| Pago repetido | `POST /api/checkout/pagar` exige el header `Idempotency-Key`. Repetir la solicitud devuelve el mismo pedido; la misma clave con otro carrito responde 409 | [Decisiones de la API](Backend/API.md#7-decisiones-tomadas) |
| Pago | Es simulado, sin pasarela real. Una tarjeta que termina en `0000` se rechaza, para poder probar el caso | [Decisiones de la API](Backend/API.md#7-decisiones-tomadas) |
| Precios | El precio vive en la variante. El pedido guarda una copia del SKU, el nombre, el precio y el descuento del momento de la compra | [Copias históricas](Database/README.md#copias-históricas) |
| Saldos guardados | La existencia, los usos del cupón y lo devuelto por línea se guardan como columnas, y solo los actualiza el SP que escribe el movimiento, en la misma transacción | [Saldos y contadores](Database/README.md#saldos-y-contadores) |
| Sesiones | El access token dura 15 minutos. El refresh token va en una cookie `httpOnly` y rota en cada uso. Las sesiones y la revocación viven en Redis, no en SQL Server; si Redis cae, la autenticación responde 503 | [Redis](Backend/README.md#redis) |
| Redis | No guarda datos de negocio. Existencias, reservas, idempotencia, cupones y pedidos están solo en SQL Server | [Redis](Backend/README.md#redis) |
| Registro | El registro no pide contraseña: se crea con un enlace de un solo uso enviado por correo, y la respuesta es la misma para cualquier correo | [Decisiones de la API](Backend/API.md#7-decisiones-tomadas) |
| Datos de otro cliente | El pedido, el carrito o la dirección de otro cliente responden 404, igual que si no existieran | [Decisiones de la API](Backend/API.md#7-decisiones-tomadas) |
| Cancelación y devolución | El cliente puede cancelar su pedido antes del despacho. Las devoluciones las registra el Operador o el Administrador, por línea y solo sobre pedidos entregados | [Ciclo de vida del pedido](#ciclo-de-vida-del-pedido) |
| Reportes | Solo cuentan pedidos completados, restan las devoluciones y no incluyen el envío. Se agrupan por fecha de Guatemala, no por fecha UTC | [Vistas y funciones](Database/README.md#vistas-y-funciones) |
| Recoger en sucursal | Un método de envío sin costo que pide una sucursal activa en lugar de una dirección | [Decisiones de la API](Backend/API.md#7-decisiones-tomadas) |
| Imágenes | Se guardan en el disco del servidor (un volumen de Docker), no en un almacenamiento externo | [Decisiones de la API](Backend/API.md#7-decisiones-tomadas) |

Las librerías de cada parte, con el motivo de cada elección, están en [Librerías](#librerías).

---

## Ciclo de vida del pedido

```mermaid
stateDiagram-v2
    direction LR
    [*] --> PAGADO: pago aprobado
    PAGADO --> EN_PREPARACION: Operador, Administrador
    PAGADO --> CANCELADO: Cliente, Operador, Administrador
    EN_PREPARACION --> DESPACHADO: Operador, Administrador
    EN_PREPARACION --> CANCELADO: Cliente, Operador, Administrador
    DESPACHADO --> ENTREGADO: Operador, Administrador
    ENTREGADO --> DEVUELTO_PARCIAL: Operador, Administrador
    ENTREGADO --> DEVUELTO: Operador, Administrador
    DEVUELTO_PARCIAL --> DEVUELTO: Operador, Administrador
    CANCELADO --> [*]
    DEVUELTO --> [*]
```

Cada flecha indica qué roles pueden ejecutar la transición. Las transiciones permitidas están en la tabla `TransicionEstadoPedido` y se validan en el backend y en la base: el SP comprueba el rol y un trigger comprueba el par de estados.

- El pedido nace en `PAGADO` cuando se aprueba el pago.
- Se puede cancelar solo antes del despacho. Cancelar reintegra la existencia en el kardex y libera el uso del cupón.
- Las devoluciones son por línea, sobre pedidos entregados, y nunca por más de lo vendido menos lo ya devuelto.
- Cada cambio guarda usuario, fecha y hora, estado anterior y estado nuevo.

El detalle está en [Ciclo de vida del pedido](Database/README.md#ciclo-de-vida-del-pedido) de `Database/README.md`.

---

## Inicializar y ejecutar el proyecto

Hay dos formas de levantar el proyecto en una máquina limpia: con **Docker Compose** (solo requiere Docker) o **manual** (Node y sqlcmd instalados en la máquina).

### Opción rápida: Docker Compose

Requisito: Docker con Docker Compose v2 (`docker compose version`).

```bash
cp .env.example .env          # ajusta contraseñas y JWT_ACCESS_SECRET
docker compose up -d          # SQL Server + creación de la base
docker compose --profile app up -d --build  # backend + frontend
docker compose logs -f db-init # ver que la base se creó correctamente
```

`db-init` espera a que SQL Server esté listo, ejecuta `Database/scripts` en orden y termina. Cuando muestra *Base de datos ShopCart creada correctamente.*, la base está lista en `localhost:1433`.

Con el backend y el frontend implementados, se levantan junto con la base usando el perfil `app`:

```bash
docker compose --profile app up -d --build
```

| Servicio | Perfil | Puerto | Descripción |
| :--- | :--- | :--- | :--- |
| `sqlserver` | — | `SQL_PORT` (1433) | SQL Server 2022 Developer, datos en el volumen `sqlserver-data` |
| `db-init` | — | — | Crea la base si no existe y termina |
| `redis` | — | `REDIS_PORT` (6379) | Redis 7.4 con persistencia AOF, datos en el volumen `redis-data` |
| `mailpit` | — | `MAILPIT_UI_PORT` (8025) | SMTP de desarrollo (puerto 1025 dentro de la red de compose): recibe los correos sin enviarlos. Bandeja web en `http://localhost:8025`, API en `/api/v1/messages` |
| `backend` | `app` | `BACKEND_PORT` (4000) | API; arranca cuando `db-init` terminó bien. Las imágenes de producto subidas viven en el volumen `imagenes` |
| `frontend` | `app` | `FRONTEND_PORT` (8080) | Sitio servido por nginx; reenvía `/api` (también `/api/imagenes`) al backend |

Todos los puertos se publican en `PUERTOS_HOST` (por defecto `127.0.0.1`), así que solo se alcanzan desde la misma máquina: SQL Server, Redis y la bandeja de Mailpit, que muestra los enlaces de contraseña, no quedan expuestos en la red. Con `PUERTOS_HOST=0.0.0.0` se publican en todas las interfaces. No lo uses en un servidor: Docker se salta las reglas de `ufw`.

El registro y la recuperación de contraseña mandan un correo con un enlace. En desarrollo ábrelo en la bandeja de Mailpit; con el túnel o en producción configura `SMTP_*` con un proveedor real. Las imágenes subidas se guardan en el disco del servidor (volumen `imagenes`), no en un almacenamiento externo; el límite de tamaño de nginx para esas subidas se explica en [Frontend/README.md](Frontend/README.md#con-docker-compose).

Comandos útiles:

| Comando | Para |
| :--- | :--- |
| `docker compose ps` | Ver el estado de los servicios |
| `DB_RESET=true docker compose run --rm db-init` | Borrar y volver a crear la base con los datos iniciales |
| `DB_PRUEBAS=true docker compose run --rm db-init` | Ejecutar las pruebas de integridad de la base (`Database/pruebas`); no deja datos |
| `docker compose down` | Detener todo y conservar los datos. Usa `down` y no `stop`: los servicios tienen `restart: always` y uno detenido con `stop` vuelve a arrancar cuando se reinicia Docker o el equipo |
| `docker compose down -v` | Detener todo y borrar el volumen de la base |

`docker compose up` no borra la base en cada arranque: `db-init` la crea solo si no existe y, si ya existe, aplica solo los scripts incrementales de `Database/scripts` (prefijo numérico 100 en adelante, idempotentes) para actualizarla sin perder datos. En equipos con Apple Silicon, la imagen de SQL Server corre emulada (`platform: linux/amd64`).

#### Integración continua y despliegue

El workflow `.github/workflows/ci-despliegue.yml` se ejecuta en cada pull request y en cada push a `main`, en los runners de GitHub:
- **Backend:** typecheck, lint, formato, pruebas unitarias y pruebas de integración (testcontainers levanta SQL Server y Redis, y además corre `Database/pruebas`).
- **Frontend:** typecheck, lint, formato, pruebas y build.

Por ahora no hay despliegue automático. En el servidor se despliega a mano desde esta carpeta con `docker compose --env-file /opt/shopcart/.env --profile app up -d --build` (el `.env` del servidor vive fuera del repo; `db-init` actualiza la base existente con los scripts incrementales, sin `DB_RESET` y sin perder datos, así que conviene un respaldo antes: ver [Actualizar una base existente](Database/README.md#actualizar-una-base-existente)) y se comprueba que `/api/health` responda a través de nginx.

El sitio se publica con un túnel de Cloudflare gestionado en el host (`cloudflared` como servicio de systemd), fuera de docker compose. Las copias de referencia de su configuración están en `.cloudflared/` y las credenciales del túnel nunca se versionan. En el `.env` del servidor, `APP_URL_PUBLICA` y `CORS_ORIGIN` llevan la URL pública del túnel, y `FRONTEND_PORT` y `BACKEND_PORT` deben coincidir con los puertos de `.cloudflared/shopcart.yml`. Un cambio de tablas no requiere pasos manuales: llega en un script incremental, que `db-init` aplica en el despliegue sin borrar datos. Cómo respaldar y restaurar está en el [manual técnico](docs/manual-tecnico/README.md#operación).

### Opción manual

Sin Docker Compose, cada parte se levanta por separado, con Node y `sqlcmd` instalados en la máquina:

1. **SQL Server, la base y el backend:** [Ejecutar en local](Backend/README.md#ejecutar-en-local) en `Backend/README.md` (requisitos, SQL Server, creación de la base, `.env`, scripts de npm y verificación). Las demás formas de crear la base están en [Database/README.md](Database/README.md#crear-la-base-de-datos).
2. **Frontend:** [En desarrollo](Frontend/README.md#en-desarrollo) en `Frontend/README.md`.

Si algo falla al arrancar (conexión a SQL Server, Redis o variables del `.env`), revisa [Problemas comunes](Backend/README.md#problemas-comunes).

### Credenciales de prueba

Creadas por `090_datos_semilla.sql`:

| Rol | Correo | Contraseña | Uso |
| :--- | :--- | :--- | :--- |
| Administrador | `admin@shopcart.gt` | `Admin#2026` | |
| Operador | `operador@shopcart.gt` | `Operador#2026` | |
| Cliente | `cliente@shopcart.gt` | `Cliente#2026` | Dos direcciones (Casa y Oficina) y dos tarjetas guardadas: VISA crédito `4242` (predeterminada) y MASTERCARD débito `5454` |
| Cliente | `cliente2@shopcart.gt` | `Cliente#2026` | Segundo cliente: sus recursos son ajenos para `cliente@` (404) |
| Cliente (inactivo) | `inactivo@shopcart.gt` | `Cliente#2026` | Login responde `403 USUARIO_INACTIVO` |
| Cliente | `cliente3@shopcart.gt` | `Cliente#2026` | Dueño de los 7 pedidos de ejemplo (usuario 6, dirección 5) |

Cupones de prueba (las vigencias se calculan desde la fecha en que se crea la base):

| Código | Regla | Para probar |
| :--- | :--- | :--- |
| `BIENVENIDA10` | 10 % sobre todo el carrito, vigente | Cupón válido |
| `VERANO25` | Q25.00 en la categoría Camisetas, compra mínima de Q300.00 | `CUPON_NO_APLICA`, `CUPON_MINIMO_NO_ALCANZADO` |
| `VENCIDO5` | 5 %, su vigencia terminó ayer | `CUPON_VENCIDO` |
| `AGOTADO5` | 5 %, límite total de 1 uso ya alcanzado | `CUPON_AGOTADO` |
| `PROXIMO15` | 15 %, empieza en 30 días | `CUPON_NO_VIGENTE` |
| `INACTIVO5` | 5 %, desactivado | `CUPON_INACTIVO` |

Pedidos de ejemplo del cliente 6 (`cliente3@`), creados con los SPs reales y con las fechas repartidas (relativas al día en que se crea la base; las horas son UTC):

| IDPedido | Creado | Estado | Contenido |
| :---: | :--- | :--- | :--- |
| 1 | hace 12 días, 15:30 | `ENTREGADO` | 2 × `CAM-BAS-NEG-M` + 1 × `PAN-JOG-GRI-M`, envío Estándar |
| 2 | hace 9 días, **02:00** | `ENTREGADO` | `PAN-JEA-AZU-30` + `ACC-GOR-NEG-U`, Express. Son las 20:00 del día anterior en Guatemala: prueba la agrupación por fecha local |
| 3 | hace 8 días, 14:00 | `CANCELADO` | 4 × `CAM-BAS-BLA-M` con `VERANO25`, recoger en Sucursal Zona 10 (la cancelación reintegró la existencia y liberó el cupón) |
| 4 | hace 6 días, 16:00 | `ENTREGADO` | 4 × `CAM-BAS-BLA-M` + `ACC-GOR-ROJ-U` con `VERANO25` (deja `UsosActuales = 1`) |
| 5 | hace 4 días, 18:00 | `DEVUELTO_PARCIAL` | 3 × `CAM-BAS-AZU-L` + 2 × `ACC-GOR-ROJ-U`; se devolvió 1 × `CAM-BAS-AZU-L` (Q95.00) |
| 6 | hace 2 días, 09:00 | `EN_PREPARACION` | `PAN-JOG-NEG-L` + `PAN-JEA-NEG-34`, Express |
| 7 | hace 1 día, 10:00 | `PAGADO` | `CAM-BAS-NEG-M` + `PAN-JEA-AZU-32`, recoger en Sucursal Zona 10 |

Cómo la semilla reescribe las fechas y comprueba existencias y cupones: [Datos semilla](Database/README.md#datos-semilla).

Catálogo de ejemplo: 4 categorías, atributos Talla y Color, 7 productos (uno inactivo, `Bufanda de lana`) y 16 variantes con su existencia inicial en el kardex. Variantes útiles para pruebas: `CAM-LIM-NEG-M` tiene una sola unidad (compra concurrente de la última unidad), `CAL-TEN-NEG-41` está inactiva con 5 unidades y `CAL-TEN-BLA-42` está agotada.

Sucursales de retiro (método de envío "Recoger en sucursal", sin dirección del cliente; los pedidos 3 y 7 se recogen en Sucursal Zona 10):

| IDSucursal | Nombre | Teléfono | Municipio, departamento | Estado |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `Sucursal Zona 10` | `24001010` | Guatemala, Guatemala | activa |
| 2 | `Sucursal Zona 1` | `24001001` | Guatemala, Guatemala | activa |
| 3 | `Sucursal Mixco` | `24001020` | Mixco, Guatemala | activa |
| 4 | `Sucursal Antigua` | `24001030` | Antigua Guatemala, Sacatepéquez | **inactiva** (no se ofrece en el checkout) |

---

## Backend

La documentación del backend está en [Backend/README.md](Backend/README.md):

- [Librerías](Backend/README.md#librerías) de producción, desarrollo y pruebas
- [Ejecutar en local](Backend/README.md#ejecutar-en-local): requisitos, variables del `.env` y scripts de npm
- [Estructura del proyecto](Backend/README.md#estructura-del-proyecto), [responsabilidad de cada capa](Backend/README.md#responsabilidad-de-cada-capa) y [flujo de una petición](Backend/README.md#flujo-de-una-petición)
- [Redis](Backend/README.md#redis): claves, TTL, sesiones, caché y qué pasa si falla
- [Pruebas](Backend/README.md#pruebas): unitarias, de integración y su relación con los criterios RF-01 a RF-09

El backend no contiene SQL: todo el acceso a datos pasa por `executeSp`, que solo ejecuta stored procedures, y el login `shopcart_app` solo tiene permiso `EXECUTE`.

### Versión 1: módulos por capas

Es la versión de la rama `main`. Todos los módulos resuelven una petición con el mismo recorrido; el ejemplo es «cancelar pedido».

[![Recorrido de cancelar un pedido en la versión 1: rutas, middlewares, controlador, servicio, repositorio, executeSp y stored procedure](diagramas/v1/backend-capas.svg)](diagramas/v1/backend-capas.svg)

Son 16 módulos, y solo `perfil` y `usuarios` dependen de otro (`auth`).

[![Los 16 módulos agrupados por área, con sus endpoints, stored procedures y dependencias](diagramas/v1/backend-modulos.svg)](diagramas/v1/backend-modulos.svg)

### Versión 2: slices con puertos y adaptadores

Es la versión de la rama `develop`, con la migración en curso: `sistema` y `pedidos` ya son slices, y los otros 14 módulos conservan las capas. Cada caso de uso tiene su propia carpeta y depende de interfaces, no de SQL Server ni de Redis. La comparación está en [Qué cambia respecto a la versión 1](ESTRUCTURA.md#qué-cambia-respecto-a-la-versión-1).

[![El mismo caso en la versión 2: endpoint, caso de uso, puertos, adaptadores y stored procedure](diagramas/v2/backend-capas.svg)](diagramas/v2/backend-capas.svg)

---

## Frontend

La documentación del frontend (Fase 2) está en [Frontend/README.md](Frontend/README.md):

- [Librerías](Frontend/README.md#librerías) de la aplicación, del build y de pruebas
- [Ejecutar](Frontend/README.md#ejecutar) con Docker Compose (nginx) o en desarrollo (Vite)
- [Estructura](Frontend/README.md#estructura) de carpetas y convenciones

Las páginas presentan con componentes y leen datos con hooks; solo `services/` habla con la API.

[![Carpetas de src del frontend y sus dependencias: router, templates, pages, components, hooks, services y auth](diagramas/v1/frontend.svg)](diagramas/v1/frontend.svg)

---

## Base de datos

La documentación de la base de datos está en [Database/README.md](Database/README.md):

- [Cómo crearla](Database/README.md#crear-la-base-de-datos): Docker Compose, `docker-init.sh` o `script.sql` (SSMS / sqlcmd)
- [Catálogos y datos semilla](Database/README.md#datos-iniciales)
- [Tablas por módulo](Database/README.md#tablas-por-módulo) y [diagrama entidad-relación](Database/README.md#diagrama-entidad-relación)
- [Ciclo de vida del pedido](Database/README.md#ciclo-de-vida-del-pedido), [reglas de integridad](Database/README.md#reglas-de-integridad-en-la-base) y [normalización](Database/README.md#normalización)
- [Patrón de los stored procedures que escriben](Database/README.md#patrón-de-los-stored-procedures-que-escriben), [vistas y funciones](Database/README.md#vistas-y-funciones) e [índices](Database/README.md#índices-principales)
- [Pruebas de integridad](Database/README.md#pruebas-de-integridad)

### Tablas

Son 30 tablas agrupadas por módulo. El diagrama de [Database/README.md](Database/README.md#diagrama-entidad-relación) agrega los `CHECK`, los `UNIQUE` de varias columnas y los índices filtrados.

[![Diagrama entidad-relación de ShopCart: 30 tablas agrupadas por módulo](diagramas/v2/base-de-datos.svg)](diagramas/v2/base-de-datos.svg)

### Scripts

Una base nueva ejecuta los 21 scripts en orden. Una existente conserva sus datos y solo ejecuta los de número 100 o mayor.

[![Qué scripts ejecuta docker-init.sh en una base nueva y en una existente](diagramas/v1/scripts-sql.svg)](diagramas/v1/scripts-sql.svg)

---

## Documentación de la API

La referencia completa de endpoints, con accesos por rol, stored procedure de cada uno, ejemplos y códigos de error, está en [Backend/API.md](Backend/API.md). Con el backend corriendo, la especificación interactiva está en `http://localhost:4000/api/docs`.
