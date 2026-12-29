# Manual técnico de ShopCart

Cómo instalar, configurar, operar y mantener ShopCart. Está escrito para quien administra el servidor o va a modificar el código, y supone manejo básico de la terminal, Docker y SQL.

## Versiones

Este documento contiene lo que es igual en todas las versiones. Lo que cambia entre ellas es la organización del código del backend, y tiene un manual por versión:

| Versión | Implementación | Rama | Estado | Manual |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Módulos por capas | `main` | Completa: cubre las dos fases del reto | [v1/README.md](v1/README.md) |
| 2 | Slices con puertos y adaptadores | `develop` | En migración: 2 módulos migrados y 14 pendientes al 28 de diciembre de 2026 | [v2/README.md](v2/README.md) |

La base de datos, la API, el frontend y la operación son los mismos en las dos: pasar de una versión a otra no cambia ningún endpoint ni requiere migrar datos.

**Cuando haya una implementación nueva:** si completa la versión 2, se actualiza [su tabla de avance](v2/README.md#estado-de-la-migración). Si es otra forma de organizar el sistema, se agrega una carpeta `v3/` y una fila en esta tabla, sin tocar las anteriores.

Los conceptos detrás de cada decisión están en el [marco teórico](../marco-teorico/README.md). Cómo se usa el sitio, pantalla por pantalla, está en el [manual de usuario](../manual-usuario/README.md).

## Contenido

1. [Descripción del sistema](#descripción-del-sistema)
2. [Arquitectura](#arquitectura)
3. [Requisitos](#requisitos)
4. [Instalación](#instalación)
5. [Configuración](#configuración)
6. [Componentes](#componentes)
7. [Procesos críticos](#procesos-críticos)
8. [Seguridad](#seguridad)
9. [Operación](#operación)
10. [Pruebas e integración continua](#pruebas-e-integración-continua)
11. [Solución de problemas](#solución-de-problemas)
12. [Límites conocidos](#límites-conocidos)

---

## Descripción del sistema

ShopCart es una tienda en línea con su consola de administración. El cliente navega el catálogo, arma su carrito, aplica un cupón, paga y sigue su pedido. El personal prepara y despacha pedidos, controla la existencia y consulta las ventas.

| Requisito | Módulo | Qué resuelve |
| :--- | :--- | :--- |
| RF-01 | Autenticación | Registro, inicio de sesión, roles, recuperación de contraseña y desactivación de usuarios |
| RF-02 | Catálogo | Categorías, productos con variantes, imágenes, búsqueda y filtros |
| RF-03 | Inventario | Existencias, kardex, entradas y ajustes |
| RF-04 | Carrito | Carrito de cliente y de invitado, con fusión al iniciar sesión |
| RF-05 | Cupones | Porcentaje o monto fijo, vigencia, mínimo de compra y límites de uso |
| RF-06 | Checkout y pago | Reserva de existencia por 15 minutos y pago que no se duplica |
| RF-07 | Pedidos | Ciclo de vida, cancelación y devoluciones por línea |
| RF-08 | Reportes | Ventas, productos más vendidos, carritos abandonados y exportación a Excel y PDF |
| RF-09 | Bitácora | Registro inmutable de los cambios |

### Roles y permisos

Cada usuario tiene un solo rol. El backend comprueba el rol en cada endpoint, y los stored procedures comprueban además a quién pertenece cada dato.

| Función | Invitado | Cliente | Operador | Administrador |
| :--- | :---: | :---: | :---: | :---: |
| Ver el catálogo | Sí | Sí | Sí | Sí |
| Usar el carrito | Sí, con un token | El suyo | — | — |
| Aplicar cupones, checkout y pago | — | Sí | — | — |
| Direcciones y tarjetas guardadas | — | Las suyas | — | — |
| Consultar pedidos | — | Los suyos | Todos | Todos |
| Cancelar un pedido antes del despacho | — | Los suyos | Sí | Sí |
| Avanzar el estado y registrar devoluciones | — | — | Sí | Sí |
| Inventario: existencias, kardex, entradas y ajustes | — | — | Sí | Sí |
| Catálogo, precios, cupones y sucursales | — | — | — | Sí |
| Usuarios, reportes, bitácora y configuración | — | — | — | Sí |

---

## Arquitectura

[![Arquitectura de ShopCart: navegador, túnel de Cloudflare, nginx, API, SQL Server, Redis, correo e imágenes](../../diagramas/v2/arquitectura.svg)](../../diagramas/v2/arquitectura.svg)

| Componente | Tecnología | Responsabilidad |
| :--- | :--- | :--- |
| Sitio web | React 19, servido por nginx | Interfaz de la tienda y de la consola. nginx reenvía `/api` al backend, así que el navegador usa un solo origen |
| API | Node.js 24, TypeScript y Express 5 | Autenticación, validación y coordinación. No contiene SQL |
| Base de datos | SQL Server 2019 o superior | Datos y reglas críticas: transacciones, bloqueos, existencias, cupones e idempotencia |
| Redis | Redis 7.4 | Sesiones, revocación de tokens, bloqueo de login, límite de solicitudes, caché y avisos en tiempo real. No guarda datos de negocio |
| Correo | SMTP (Mailpit en desarrollo) | Enlaces para crear y restablecer la contraseña |
| Imágenes | Volumen `imagenes` | Fotos de producto subidas desde la consola |
| Túnel | `cloudflared` en el servidor | Publica el sitio sin abrir puertos. Corre fuera de Docker Compose |

### Recorrido de una petición

1. nginx recibe la petición y reenvía `/api` al backend.
2. El backend le asigna un `requestId`, comprueba el token y el rol, y valida los datos de entrada.
3. La lógica del caso llama a un stored procedure por medio de `executeSp`, el único acceso a la base.
4. El stored procedure valida las reglas y confirma la transacción, o lanza un error con número `50xxx`.
5. Si hubo un cambio, el backend invalida la caché y avisa a las pantallas abiertas, siempre después de confirmar.
6. La API responde en JSON. Los errores tienen un formato único, con código, mensaje y `requestId`.

Los pasos 2 a 5 se reparten en archivos distintos según la versión: [versión 1](v1/README.md#recorrido-de-una-petición) y [versión 2](v2/README.md#recorrido-de-una-petición).

---

## Requisitos

**Con Docker Compose (recomendado):** Docker con Compose v2. No hace falta instalar Node, SQL Server ni Redis. En equipos con Apple Silicon, SQL Server corre emulado.

**Sin Docker o para desarrollar:** Node.js 24, SQL Server 2019 o superior, Redis 7.4 y `sqlcmd`. Las pruebas de integración necesitan Docker en cualquier caso.

Puertos que se publican en la máquina, solo en `127.0.0.1`:

| Servicio | Puerto | Variable para cambiarlo |
| :--- | :---: | :--- |
| Sitio web (nginx) | 8080 | `FRONTEND_PORT` |
| API | 4000 | `BACKEND_PORT` |
| SQL Server | 1433 | `SQL_PORT` |
| Redis | 6379 | `REDIS_PORT` |
| Bandeja de correos de Mailpit | 8025 | `MAILPIT_UI_PORT` |

---

## Instalación

Desde la raíz del repositorio:

```bash
cp .env.example .env                          # cambia las contraseñas y JWT_ACCESS_SECRET
docker compose --profile app up -d --build    # base, Redis, correo, API y sitio web
docker compose logs -f db-init                # termina con "Base de datos ShopCart creada correctamente."
```

La primera vez, el servicio `db-init` crea la base con sus objetos y datos de ejemplo, y el backend espera a que termine.

### Verificar la instalación

```bash
docker compose ps                             # backend, redis, mailpit y sqlserver en "healthy"
curl http://localhost:8080/api/health
```

La respuesta correcta es:

```json
{ "status": "ok", "sqlServer": "up", "redis": "up", "timestamp": "2026-12-29T04:06:54.115Z" }
```

Después abre <http://localhost:8080> e inicia sesión con un usuario de [Credenciales de prueba](../../README.md#credenciales-de-prueba).

Para instalar sin Docker Compose, sigue [Ejecutar en local](../../Backend/README.md#ejecutar-en-local) para la base y la API, y [En desarrollo](../../Frontend/README.md#en-desarrollo) para el sitio.

---

## Configuración

Con Docker Compose, toda la configuración está en el archivo `.env` de la raíz. Si falta una variable obligatoria o tiene un formato inválido, el servicio no arranca e indica cuál es.

> Escribe entre comillas simples los valores que contengan `#`. Sin comillas, lo que sigue se toma como comentario.

### Variables obligatorias

| Variable | Uso |
| :--- | :--- |
| `MSSQL_SA_PASSWORD` | Contraseña del administrador de SQL Server. La usa `db-init` para crear y actualizar la base |
| `APP_DB_PASSWORD` | Contraseña de `shopcart_app`, el login con el que se conecta la API |
| `JWT_ACCESS_SECRET` | Firma de los tokens de acceso. Mínimo 32 caracteres; se recomiendan 64 aleatorios |

### Antes de publicar en un servidor

| Qué revisar | Por qué |
| :--- | :--- |
| Las tres variables obligatorias tienen valores propios | Los de `.env.example` son públicos |
| `APP_URL_PUBLICA` y `CORS_ORIGIN` llevan la URL pública del sitio | La primera arma los enlaces de los correos, y la segunda es el único origen que acepta la API |
| `SMTP_*` y `CORREO_REMITENTE` apuntan a un proveedor real | Con los valores por defecto los correos se quedan en Mailpit y nadie los recibe |
| `PUERTOS_HOST` sigue en `127.0.0.1` | Con `0.0.0.0` la base, Redis y la bandeja de correos quedan expuestos: Docker se salta las reglas de `ufw` |
| Los usuarios de ejemplo están desactivados o con otra contraseña | Una base nueva incluye un Administrador cuya contraseña está publicada en este repositorio |

La lista completa de variables, con sus valores por defecto, está en [Configurar el backend](../../Backend/README.md#4-configurar-el-backend) y en `.env.example`.

### Parámetros del negocio

Se cambian desde la consola, en Configuración, sin reiniciar nada. Cada cambio queda en la bitácora.

| Parámetro | Valor inicial | Efecto |
| :--- | :---: | :--- |
| `MinutosReserva` | 15 | Cuánto se aparta la existencia al iniciar el checkout |
| `HorasCarritoAbandonado` | 24 | Horas sin actividad para contar un carrito como abandonado |
| `PorcentajeIVA` | 12.00 | IVA incluido en los precios; se usa en el desglose del pedido |
| `UmbralBajoStock` | 5 | Existencia desde la que una variante se marca con bajo stock |

---

## Componentes

### Base de datos

Tiene 30 tablas, 103 stored procedures, 14 funciones, 4 vistas y 3 triggers, todos creados con scripts SQL escritos a mano.

- **Acceso:** la API se conecta con `shopcart_app`, que solo tiene permiso `EXECUTE`. La base rechaza cualquier `SELECT`, `INSERT`, `UPDATE` o `DELETE` directo.
- **Tipos:** montos en `DECIMAL(12,2)`, cantidades en `INT` y fechas en UTC.
- **Scripts:** los numerados del `001` al `090` crean la base. Del `100` en adelante son incrementales: se pueden ejecutar en cada arranque y actualizan una base existente sin perder datos.

| Módulo | Tablas |
| :--- | :--- |
| Seguridad | `Rol`, `Usuario`, `Direccion`, `TarjetaGuardada` |
| Catálogo | `Categoria`, `Producto`, `ProductoImagen`, `Atributo`, `ValorAtributo`, `Variante`, `VarianteValorAtributo` |
| Inventario | `TipoMovimientoInventario`, `MovimientoInventario`, `ReservaExistencia` |
| Carrito y cupones | `Carrito`, `CarritoDetalle`, `Cupon`, `UsoCupon` |
| Pedidos | `Sucursal`, `MetodoEnvio`, `EstadoPedido`, `TransicionEstadoPedido`, `Pedido`, `PedidoDetalle`, `Pago`, `HistorialEstadoPedido`, `Devolucion`, `DevolucionDetalle` |
| Auditoría | `Bitacora`, `Configuracion` |

Las columnas, relaciones y reglas de cada tabla están en [Database/README.md](../../Database/README.md).

### API

- La URL base es `/api`, y las peticiones y respuestas son JSON.
- Los montos viajan como texto con dos decimales (`"125.50"`) para no perder precisión.
- El token de acceso va en `Authorization: Bearer <token>`.
- Los listados aceptan `page`, `pageSize` (máximo 100) y `sort`, y devuelven `items`, `page`, `pageSize` y `total`.

La documentación interactiva está en `/api/docs`. Los 104 endpoints, con su rol y su stored procedure, están en [Backend/API.md](../../Backend/API.md), junto con el [catálogo de errores](../../Backend/API.md#4-catálogo-de-códigos-de-error).

### Sitio web

Es una aplicación de una sola página. Las páginas leen los datos con hooks, y solo la carpeta `services/` habla con la API. Los filtros, el orden y la página de cada tabla están en la URL, así que se pueden compartir o recargar.

Las carpetas, las rutas de la consola y los colores del tema están en [Frontend/README.md](../../Frontend/README.md).

---

## Procesos críticos

### Checkout y pago

[![Secuencia del checkout: reserva de existencia, pago idempotente y respuestas de error](../../diagramas/v2/checkout-pago.svg)](../../diagramas/v2/checkout-pago.svg)

1. `POST /api/checkout/iniciar` aparta la existencia durante 15 minutos. Si no alcanza, responde `409 STOCK_INSUFICIENTE` con el detalle.
2. `POST /api/checkout/pagar` exige el header `Idempotency-Key`. En una sola transacción crea el pedido, descuenta la existencia, registra el uso del cupón y guarda el pago.
3. Repetir el pago con la misma clave devuelve el mismo pedido, sin cobrar otra vez. La misma clave con otro contenido responde `409 IDEMPOTENCIA_CONFLICTO`.
4. Si el cliente no paga, un proceso del backend libera cada minuto las reservas vencidas.

### Sesiones

[![Secuencia de autenticación: login, uso de la API, rotación del refresh token, reutilización, cierre de sesión y caída de Redis](../../diagramas/v2/autenticacion.svg)](../../diagramas/v2/autenticacion.svg)

El token de acceso dura 15 minutos y el de renovación 7 días, en una cookie que JavaScript no puede leer. El de renovación cambia en cada uso; si alguien presenta uno ya usado, se cierra la sesión completa. Cerrar sesión, desactivar a un usuario o cambiar su contraseña o su rol tiene efecto inmediato.

### Ciclo de vida del pedido

Un pedido nace `PAGADO` y avanza por `EN_PREPARACION`, `DESPACHADO` y `ENTREGADO`. Se puede cancelar antes del despacho y devolver después de la entrega. Un cambio no permitido se rechaza dos veces: en el stored procedure y en un trigger. El diagrama de estados está en [Ciclo de vida del pedido](../../README.md#ciclo-de-vida-del-pedido).

### Existencias y kardex

La existencia cambia solo por movimientos: entrada, salida por venta, ajuste, cancelación o devolución. Cada movimiento queda en el kardex con usuario, fecha, motivo y saldo, y no se puede editar ni borrar. Un error se corrige con un ajuste.

---

## Seguridad

| Riesgo | Medida |
| :--- | :--- |
| Robo de contraseñas | Se guardan con Argon2id (64 MiB, 3 iteraciones, 4 hilos). Nadie las define por otro: cada usuario crea la suya con un enlace de un solo uso |
| Robo de sesión | Token de acceso corto y solo en memoria del navegador; token de renovación en cookie `HttpOnly`, `Secure` y `SameSite=Strict`, con rotación |
| Acceso a datos de otro cliente | La identidad sale siempre del token. Un recurso ajeno responde 404, igual que si no existiera |
| Inyección SQL | La API no contiene SQL: ejecuta stored procedures con parámetros tipados y con un login que solo puede ejecutar |
| Fuerza bruta | La cuenta se bloquea 15 minutos tras 5 intentos fallidos, y hay un límite de solicitudes por IP |
| Averiguar quién tiene cuenta | El registro y la recuperación responden lo mismo para cualquier correo |
| Datos de tarjetas | Solo se guardan titular, marca, tipo y últimos 4 dígitos. El número completo y el CVV nunca se piden |
| Alterar el historial | La bitácora y el kardex tienen triggers y permisos que impiden modificarlos |
| Archivos maliciosos | Las imágenes se validan por su contenido real y se guardan con un nombre generado |
| Fuga de secretos en los logs | Los headers de autorización y las cookies se ocultan |

---

## Operación

Los comandos se ejecutan desde la raíz del repositorio. En el servidor, donde el `.env` está fuera del repositorio, agrega `--env-file` después de `docker compose`:

```bash
docker compose --env-file /opt/shopcart/.env --profile app ps
```

### Arrancar y detener

| Comando | Efecto |
| :--- | :--- |
| `docker compose --profile app up -d` | Arranca todo |
| `docker compose --profile app down` | Detiene todo y conserva los datos |
| `docker compose --profile app restart backend` | Reinicia solo la API |

Para detener el sistema usa `down` y no `stop`: un servicio detenido con `stop` vuelve a arrancar cuando se reinicia Docker o el equipo.

> **Dos comandos borran todos los datos:** `docker compose down -v` y `DB_RESET=true docker compose run --rm db-init`. No los uses en un servidor.

### Vigilar el estado

`GET /api/health` es público y sirve para un monitor externo:

| `status` | HTTP | Significado | Qué deja de funcionar |
| :--- | :---: | :--- | :--- |
| `ok` | 200 | Todo responde | Nada |
| `degradado` | 200 | Redis no responde | Iniciar sesión y todo lo que requiere sesión (503). El catálogo sigue funcionando |
| `caido` | 503 | SQL Server no responde | Todo |

Con Redis caído el código HTTP sigue siendo 200, así que un monitor debe revisar también el campo `status`.

### Consultar los logs

La API escribe una línea JSON por petición. Cada respuesta lleva un `requestId` en el header `X-Request-Id`, y los errores también en el cuerpo. Con ese valor se encuentra la petición exacta:

```bash
# Todo lo que pasó en una petición
docker compose logs backend --no-log-prefix | grep '6f1c2b0e-3d0a-4c55-9a51-1b7f0e2d9c11'

# Solo errores no controlados, de la última hora
docker compose logs backend --no-log-prefix --since 1h | grep -E '"level":(50|60)'
```

Para seguir una prueba, envía tu propio identificador con `curl -H 'X-Request-Id: mi-prueba-1' …`; la API lo respeta hasta 100 caracteres.

### Respaldar

Hay tres cosas que respaldar. Redis no hace falta: si se pierde, los usuarios solo tienen que volver a iniciar sesión.

| Qué | Dónde está |
| :--- | :--- |
| Base de datos | Volumen `sqlserver-data` |
| Imágenes de producto | Volumen `imagenes` |
| Secretos | El archivo `.env` |

```bash
mkdir -p ~/respaldos-shopcart

# 1. Base de datos: crea el respaldo, comprueba que se puede leer y lo copia fuera del contenedor
docker compose exec -T sqlserver bash -c '/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b' <<'SQL'
BACKUP DATABASE [ShopCart] TO DISK = N'/var/opt/mssql/data/ShopCart.bak' WITH INIT, COMPRESSION, CHECKSUM;
RESTORE VERIFYONLY FROM DISK = N'/var/opt/mssql/data/ShopCart.bak' WITH CHECKSUM;
GO
SQL
docker compose cp sqlserver:/var/opt/mssql/data/ShopCart.bak ~/respaldos-shopcart/ShopCart.bak

# 2. Imágenes
docker compose exec -T backend tar -C /app/datos -czf - imagenes > ~/respaldos-shopcart/imagenes.tar.gz
```

Cada ejecución reemplaza el respaldo anterior: cambia el nombre de los archivos si quieres conservar varios. Guárdalos fuera del repositorio y en otro equipo, porque contienen datos personales.

### Restaurar

Restaurar **reemplaza todos los datos actuales** por los del respaldo.

```bash
# 1. Detiene la API para que nadie escriba
docker compose --profile app stop backend

# 2. Copia el respaldo y da permiso de lectura a SQL Server
docker compose cp ~/respaldos-shopcart/ShopCart.bak sqlserver:/var/opt/mssql/data/ShopCart.bak
docker compose exec -u root sqlserver chown mssql /var/opt/mssql/data/ShopCart.bak

# 3. Restaura y vuelve a enlazar el login de la aplicación
docker compose exec -T sqlserver bash -c '/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b' <<'SQL'
ALTER DATABASE [ShopCart] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
RESTORE DATABASE [ShopCart] FROM DISK = N'/var/opt/mssql/data/ShopCart.bak' WITH REPLACE, CHECKSUM;
ALTER DATABASE [ShopCart] SET MULTI_USER;
GO
USE [ShopCart];
ALTER USER [shopcart_app] WITH LOGIN = [shopcart_app];
GO
SQL

# 4. Arranca la API; db-init aplica los scripts incrementales que falten
docker compose --profile app up -d

# 5. Imágenes
docker compose exec -T backend tar -C /app/datos -xzf - < ~/respaldos-shopcart/imagenes.tar.gz
```

**En un servidor nuevo**, instala primero el sistema como en [Instalación](#instalación) y después sigue estos mismos pasos. Ahí importan dos que en el servidor original no se notan:

- Sin el `chown`, la restauración falla con `Operating system error 5 (Access is denied)`.
- Sin el `ALTER USER`, la API no se conecta (`Login failed for user 'shopcart_app'`): el usuario guardado en el respaldo pertenece al login del servidor anterior.

### Actualizar a una versión nueva

1. [Respalda](#respaldar) la base y las imágenes.
2. Trae el código nuevo al servidor.
3. Reconstruye con `docker compose --profile app up -d --build`. `db-init` aplica los scripts `100` en adelante y conserva los datos.
4. Comprueba `/api/health` y revisa `docker compose logs db-init`.

Para volver atrás, regresa el código al commit anterior y repite el paso 3. Si la actualización incluyó scripts SQL nuevos, restaura también el respaldo: los scripts no se deshacen solos.

### Cambiar contraseñas y secretos

| Qué | Cómo |
| :--- | :--- |
| `APP_DB_PASSWORD` | Cambiarla solo en `.env` no basta: el login ya existe en la base. Ejecuta como `sa` `ALTER LOGIN [shopcart_app] WITH PASSWORD = N'<nueva>';`, actualiza `.env` y aplica con `docker compose --profile app up -d` |
| `MSSQL_SA_PASSWORD` | Igual, con `ALTER LOGIN [sa]`. El valor del servidor y el de `.env` deben coincidir, porque lo usa `db-init` |
| `JWT_ACCESS_SECRET` | Cámbialo en `.env` y aplica con `docker compose --profile app up -d`. Los tokens de acceso vigentes dejan de valer y el sitio los renueva solo |

### Publicar con el túnel de Cloudflare

El sitio se publica con `cloudflared` como servicio de systemd, fuera de Docker Compose. En `.cloudflared/` hay copias de referencia de su configuración; las credenciales no se versionan.

- Los puertos de `shopcart.yml` deben coincidir con `FRONTEND_PORT` y `BACKEND_PORT`.
- El estado se consulta con `systemctl status cloudflared-shopcart` y los logs con `journalctl -u cloudflared-shopcart`.

---

## Pruebas e integración continua

| Suite | Comando | Necesita Docker |
| :--- | :--- | :---: |
| Backend, unitarias | `npm run test:unit` en `Backend/` | No |
| Backend, integración | `npm run test:integration` en `Backend/` | Sí: levanta SQL Server y Redis reales |
| Frontend | `npm test` en `Frontend/` | No |
| Reglas de integridad de la base | `DB_PRUEBAS=true docker compose run --rm db-init` | Sí; no deja datos |

Antes de entregar un cambio ejecuta también `npm run typecheck`, `npm run lint` y `npx prettier --check .` en la carpeta que tocaste.

GitHub Actions repite todo en cada pull request y en cada push a `main`. Los cambios en `develop` no se comprueban solos, así que ahí hay que correr las pruebas a mano. No hay despliegue automático.

---

## Solución de problemas

| Síntoma | Causa probable | Qué hacer |
| :--- | :--- | :--- |
| `Define MSSQL_SA_PASSWORD en .env` al usar Compose | Falta el `.env`, o en el servidor falta `--env-file` | Crea el archivo o agrega la opción |
| `port is already allocated` | Otro programa usa el puerto | Cambia la variable del puerto en `.env` ([Requisitos](#requisitos)) |
| El backend no arranca y lista variables | Falta una variable o su formato es inválido | Corrige las que indica el mensaje |
| `Login failed for user 'shopcart_app'` | La contraseña de `.env` no es la de la base, o se restauró un respaldo de otro servidor | [Cambia la contraseña](#cambiar-contraseñas-y-secretos) o ejecuta el `ALTER USER` de [Restaurar](#restaurar) |
| Iniciar sesión responde `503 SERVICIO_NO_DISPONIBLE` | Redis no responde | `docker compose ps redis` y `docker compose logs redis` |
| El usuario no recibe el correo | `SMTP_*` sigue apuntando a Mailpit, o el proveedor rechaza el envío | Revisa la bandeja en `http://localhost:8025` y los logs del backend |
| Los enlaces de los correos llevan a `localhost` | `APP_URL_PUBLICA` no tiene la URL pública | Corrígela y aplica con `up -d` |
| El navegador bloquea la API por CORS | `CORS_ORIGIN` no coincide con la dirección del sitio, incluido el puerto | Corrígela y aplica con `up -d` |
| `429 CUENTA_BLOQUEADA` | 5 intentos fallidos con ese correo | Espera el tiempo que indica el header `Retry-After` (15 minutos por defecto) |
| `413` al subir una imagen | Supera `IMAGENES_MAX_MB` | Reduce la imagen. Si subes el límite, sube también `client_max_body_size` en `Frontend/nginx.conf` |
| `500 ERROR_INTERNO` | Error no controlado | Busca el `requestId` en los [logs](#consultar-los-logs) |

Los problemas propios de una instalación sin Docker están en [Problemas comunes](../../Backend/README.md#problemas-comunes).

---

## Límites conocidos

| Límite | Consecuencia |
| :--- | :--- |
| El pago es simulado | No hay cobro real. Para vender hace falta integrar una pasarela. Una tarjeta que termina en `0000` se rechaza, para probar ese caso |
| SQL Server corre como edición Developer | Su licencia es solo para desarrollo y pruebas. Un uso comercial requiere otra edición (`MSSQL_PID` en `docker-compose.yml`). La edición Express no admite `COMPRESSION` en los respaldos |
| Las imágenes viven en el disco del servidor | Para correr varias copias de la API haría falta un volumen compartido |
| Los respaldos son manuales | Hay que programarlos en el servidor, por ejemplo con `cron` |
| Los logs no se rotan | Compose no fija un tamaño máximo. En un servidor conviene configurar `max-size` y `max-file` en Docker |
| El despliegue es manual | Cada actualización sigue los pasos de [Actualizar a una versión nueva](#actualizar-a-una-versión-nueva) |
