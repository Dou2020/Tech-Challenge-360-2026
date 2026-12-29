# Manual técnico: versión 2, slices con puertos y adaptadores

Cómo está organizado el backend en la rama `develop`, qué parte ya se migró y qué archivos tocar para modificarlo. La instalación, la configuración y la operación son comunes a todas las versiones y están en el [manual general](../README.md).

| Aspecto | Detalle |
| :--- | :--- |
| Rama | `develop` |
| Estado | En migración: 2 de 16 módulos y 10 de 104 endpoints al 28 de diciembre de 2026 |
| Organización | Una carpeta por caso de uso (*slice*), que depende de interfaces y no de SQL Server ni de Redis |
| Teoría | [Marco teórico de la versión 2](../../marco-teorico/v2/README.md) |
| Versión anterior | [Versión 1: módulos por capas](../v1/README.md) |

## Contenido

1. [Qué cambia respecto a la versión 1](#qué-cambia-respecto-a-la-versión-1)
2. [Estado de la migración](#estado-de-la-migración)
3. [Recorrido de una petición](#recorrido-de-una-petición)
4. [Carpetas](#carpetas)
5. [Anatomía de un slice](#anatomía-de-un-slice)
6. [Puertos y raíz de composición](#puertos-y-raíz-de-composición)
7. [Regla de dependencias](#regla-de-dependencias)
8. [Cómo hacer cambios](#cómo-hacer-cambios)
9. [Migrar un módulo](#migrar-un-módulo)
10. [Pruebas](#pruebas)

---

## Qué cambia respecto a la versión 1

| Aspecto | Versión 1 | Versión 2 |
| :--- | :--- | :--- |
| Unidad de organización | El módulo, con un archivo por capa | El caso de uso, con una carpeta propia |
| «Cancelar pedido» | Repartido en cinco archivos compartidos con los demás endpoints de pedidos | Cuatro archivos en `cancelar-pedido/`, que solo usa ese caso |
| De qué depende la lógica | Del repositorio y la caché, importados directamente | De interfaces (puertos) que recibe como parámetro |
| Quién conecta las piezas | Los `import` de cada archivo | `contenedor.ts` y el `*.modulo.ts` de cada feature |
| Cómo se cuidan las dependencias | Por convención | Con una prueba automática |

**No cambian** la API, los stored procedures, la base de datos, el frontend ni la operación.

## Estado de la migración

La migración avanza por fases, y cada una deja el sistema completo y funcionando. Mientras dura, los módulos pendientes conservan la estructura de la versión 1.

| Fase | Contenido | Endpoints | Estado |
| :---: | :--- | :---: | :--- |
| 1 | Base compartida: `nucleo/`, `infraestructura/`, `http/`, `contenedor.ts` y la prueba de arquitectura | — | Terminada |
| 2 | `sistema` y `pedidos` | 10 | Terminada |
| 3 | `direcciones`, `tarjetas`, `sucursales` | 16 | Siguiente |
| 4 | `configuracion`, `bitacora`, `cupones` | 11 | Pendiente |
| 5 | `inventario` y el proceso que libera reservas | 5 | Pendiente |
| 6 | `carrito`, `checkout` | 12 | Pendiente |
| 7 | `catalogo` | 27 | Pendiente |
| 8 | `reportes` | 6 | Pendiente |
| 9 | `auth`, `perfil`, `usuarios` | 17 | Pendiente |
| 10 | Cierre: se elimina `src/modules/` | — | Pendiente |

Al terminar una fase, actualiza esta tabla, el estado del inicio de este documento y la tabla de versiones del [manual general](../README.md#versiones).

---

## Recorrido de una petición

[![El mismo caso en la versión 2: endpoint, caso de uso, puertos, adaptadores y stored procedure](../../../diagramas/v2/backend-capas.svg)](../../../diagramas/v2/backend-capas.svg)

```
middlewares → <caso>.endpoint → <caso>.caso → puerto ⇠ <caso>.sp → executeSp → stored procedure
```

El caso de uso llama al puerto, y el adaptador `.sp` lo implementa. Por eso la flecha entre ellos va al revés: el adaptador conoce al caso de uso, pero el caso de uso no conoce al adaptador.

## Carpetas

| Carpeta de `src/` | Contenido |
| :--- | :--- |
| `nucleo/` | Errores, puertos comunes, tipos y funciones puras. No depende de ninguna tecnología |
| `infraestructura/` | Implementaciones compartidas: SQL Server, Redis, tokens y contraseñas, correo e imágenes |
| `http/` | Middlewares, esquemas comunes y transmisión de eventos |
| `features/` | Un slice por caso de uso, agrupados por área |
| `modules/` | Módulos pendientes de migrar, con la estructura de la versión 1 |
| `contenedor.ts` | Raíz de composición: conecta los puertos con sus implementaciones |

## Anatomía de un slice

```
features/pedidos/
├── pedidos.modulo.ts                # Conecta cada caso con sus adaptadores y registra las rutas
├── compartido/                      # Lo que usan dos o más casos de pedidos
└── cancelar-pedido/
    ├── cancelarPedido.endpoint.ts   # HTTP: ruta, roles, validación y respuesta
    ├── cancelarPedido.schema.ts     # Datos de entrada (zod)
    ├── cancelarPedido.caso.ts       # Caso de uso y los puertos que necesita
    └── cancelarPedido.sp.ts         # Adaptador: SP_Pedidos_Cancelar
```

El caso de uso declara lo que necesita y lo recibe como parámetro:

```ts
// cancelarPedido.caso.ts
export interface PuertosCancelarPedido {
  pedidos: { cancelar(comando: ComandoCancelarPedido): Promise<PedidoDetalle> };
  avisos: AvisosPedido;
}

export function crearCancelarPedido({ pedidos, avisos }: PuertosCancelarPedido) {
  return async (comando: ComandoCancelarPedido): Promise<PedidoDetalle> =>
    avisos.cambio('CANCELADO', await pedidos.cancelar(comando));
}
```

El módulo de la feature le entrega el adaptador real:

```ts
// pedidos.modulo.ts
registrarCancelarPedido(routes, crearCancelarPedido({ pedidos: cancelarPedidoSp, avisos }));
```

`avisos.cambio` invalida la caché de reportes y después publica el evento, en ese orden, para que la pantalla que recibe el aviso lea datos nuevos.

## Puertos y raíz de composición

`contenedor.ts` es el único archivo que conoce a la vez los puertos comunes y sus implementaciones:

| Puerto de `nucleo/puertos/` | Para qué | Implementación actual |
| :--- | :--- | :--- |
| `Cache` | Leer, guardar e invalidar la caché | Redis |
| `PublicadorEventos`, `SuscriptorEventos` | Avisar que un pedido cambió | Redis (pub/sub) |
| `RevocacionSesiones` | Saber si un token fue revocado | Redis |
| `VerificadorTokens` | Comprobar el token de acceso | JWT |
| `Correo` | Enviar correos | SMTP, o memoria en las pruebas |
| `Registro` | Escribir en los logs | pino |
| `Reloj` | Obtener la fecha actual | Reloj del sistema |

Los puertos que usa un solo caso se declaran en su propio `.caso.ts`, como `pedidos` en el ejemplo anterior.

## Regla de dependencias

Las dependencias apuntan hacia el núcleo. `tests/unit/arquitectura.test.ts` revisa todos los imports de `src/` y falla si alguno rompe la regla:

| Quién | No puede importar |
| :--- | :--- |
| `nucleo/` y los casos de uso | Infraestructura, HTTP ni librerías como Express, mssql, redis o zod |
| Endpoints y esquemas | Infraestructura ni adaptadores. Del caso de uso, solo su tipo |
| Adaptadores e infraestructura | HTTP |
| Una feature | Otra feature |

El mensaje indica el archivo, lo que importó y la regla:

```
features/pedidos/cancelar-pedido/cancelarPedido.caso.ts → mssql: caso no usa ese paquete
```

Si falla, corrige el import, no la prueba. Los módulos de `src/modules/` quedan fuera de la revisión hasta que se migren.

---

## Cómo hacer cambios

### Agregar un caso de uso a una feature migrada

1. **Base:** escribe el stored procedure en un script nuevo de `Database/scripts/`, con número 100 o mayor y que se pueda ejecutar varias veces.
2. **Caso de uso:** crea `features/<feature>/<caso>/<caso>.caso.ts` con la interfaz `Puertos<Caso>` y la función `crear<Caso>(puertos)`.
3. **Adaptador:** implementa el puerto en `<caso>.sp.ts` con `executeSp`.
4. **HTTP:** define la entrada en `<caso>.schema.ts` y la ruta en `<caso>.endpoint.ts`, con `authorize` y `validate`.
5. **Conexión:** arma el caso en `<feature>.modulo.ts`. Las rutas fijas (`/estados`) van antes que las que llevan un parámetro (`/:id`).
6. **Documentación:** actualiza `Backend/API.md` y `src/docs/openapi.yaml`.
7. **Pruebas:** agrega las unitarias del caso y del adaptador, y una de integración.

Para empezar, copia `features/sistema/` si el caso es sencillo o `features/pedidos/` si es completo.

### Otros cambios

| Cambio | Qué hacer |
| :--- | :--- |
| Feature nueva | Lo anterior, más su `<feature>.modulo.ts`, y registrarla en `contenedor.ts` y `app.ts` |
| Una feature necesita algo de otra | Declara un puerto y deja que `contenedor.ts` entregue la implementación. No importes la otra feature |
| Cambio en un módulo sin migrar | Hazlo en su estructura actual, como en la [versión 1](../v1/README.md#cómo-hacer-cambios). No crees módulos nuevos en `src/modules/` |
| Error de negocio nuevo | `THROW 50xxx` en el stored procedure, su entrada en `src/nucleo/errores/codigos.ts` y una fila en el [catálogo de errores](../../../Backend/API.md#4-catálogo-de-códigos-de-error) |
| Cambio de tablas | Sigue [Cambios de esquema](../../../Database/README.md#cambios-de-esquema) |

## Migrar un módulo

Los módulos pendientes funcionan junto a los slices gracias a `src/modules/compat.ts`, que les entrega la autenticación y la transmisión de eventos ya armadas en el contenedor. Ese archivo se elimina con el último módulo.

1. Guarda la lista de pruebas con `npx vitest list --project unit` y `npx vitest list --project integration`.
2. Crea los slices moviendo la lógica del servicio, el repositorio y el controlador sin cambiar su comportamiento.
3. Escribe `<feature>.modulo.ts` con las rutas en el mismo orden que el `*.routes.ts` original.
4. Cambia el registro en `contenedor.ts` y `app.ts`, y elimina la carpeta de `src/modules/`.
5. Mueve sus pruebas unitarias y compara las listas: no debe desaparecer ningún caso.
6. Ejecuta todas las pruebas y actualiza el [estado de la migración](#estado-de-la-migración).

## Pruebas

- **Casos de uso:** reciben puertos falsos como parámetro, sin reemplazar módulos por su ruta.
- **Adaptadores `.sp`:** comprueban los parámetros y la conversión de filas, con `executeSp` simulado.
- **Arquitectura:** comprueba la regla de dependencias.
- **Integración:** son las mismas de la versión 1, y por eso sirven de red de seguridad: si pasan, la API se comporta igual.

Los comandos están en [Pruebas e integración continua](../README.md#pruebas-e-integración-continua). La plantilla completa de un slice está en [Backend/README.md](../../../Backend/README.md#estructura-del-proyecto).
