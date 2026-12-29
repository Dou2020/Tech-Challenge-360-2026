# Manual técnico: versión 1, módulos por capas

Cómo está organizado el backend en la rama `main` y qué archivos tocar para modificarlo. La instalación, la configuración y la operación son comunes a todas las versiones y están en el [manual general](../README.md).

| Aspecto | Detalle |
| :--- | :--- |
| Rama | `main` |
| Estado | Completa: 16 módulos y 104 endpoints |
| Organización | Un módulo por área del negocio, dividido en capas |
| Teoría | [Marco teórico de la versión 1](../../marco-teorico/v1/README.md) |
| Versión siguiente | [Versión 2: slices con puertos y adaptadores](../v2/README.md) |

## Contenido

1. [Recorrido de una petición](#recorrido-de-una-petición)
2. [Responsabilidad de cada capa](#responsabilidad-de-cada-capa)
3. [Código común](#código-común)
4. [Módulos](#módulos)
5. [Cómo hacer cambios](#cómo-hacer-cambios)
6. [Pruebas](#pruebas)
7. [Por qué se creó la versión 2](#por-qué-se-creó-la-versión-2)

---

## Recorrido de una petición

Todos los módulos resuelven una petición con el mismo recorrido. El diagrama usa «cancelar pedido» como ejemplo.

[![Recorrido de cancelar un pedido: rutas, middlewares, controlador, servicio, repositorio, executeSp y stored procedure](../../../diagramas/v1/backend-capas.svg)](../../../diagramas/v1/backend-capas.svg)

```
routes → middlewares → controller → service → repository → executeSp → stored procedure
```

## Responsabilidad de cada capa

Cada módulo es una carpeta `src/modules/<módulo>/` con un archivo por capa:

| Archivo | Responsabilidad | No debe |
| :--- | :--- | :--- |
| `<módulo>.routes.ts` | Declara método y ruta, y encadena autenticación, roles y validación | Contener lógica |
| `<módulo>.schemas.ts` | Define con zod la forma de los datos de entrada | Consultar la base |
| `<módulo>.controller.ts` | Lee la petición ya validada, llama al servicio y elige el código HTTP | Contener reglas de negocio |
| `<módulo>.service.ts` | Reglas y coordinación: caché, eventos, correo y conversión de filas a la respuesta | Conocer Express o SQL |
| `<módulo>.repository.ts` | Llama a los stored procedures con parámetros tipados | Construir SQL ni decidir reglas |
| `<módulo>.types.ts` | Tipos de las filas y de las respuestas | Contener código ejecutable |

Las transacciones, los bloqueos y las reglas críticas no están en ninguna de estas capas, sino en los stored procedures.

Así se ve la separación en `direcciones`. El repositorio solo conoce el stored procedure:

```ts
// direcciones.repository.ts
async listar(idUsuario: number): Promise<FilaDireccion[]> {
  const { filas } = await executeSp<FilaDireccion>('SP_Direcciones_ListarPorUsuario', [
    solicitante(idUsuario),
  ]);
  return filas;
}
```

El servicio llama al repositorio y convierte las filas en la respuesta:

```ts
// direcciones.service.ts
async listar(idUsuario: number): Promise<Direccion[]> {
  return (await direccionesRepository.listar(idUsuario)).map(aDireccion);
}
```

## Código común

| Carpeta | Contenido |
| :--- | :--- |
| `src/config/` | Variables de entorno, logger y conexiones a SQL Server y Redis |
| `src/db/` | `executeSp`, el único acceso a la base, y `sqlErrorMapper`, que traduce los errores `50xxx` a códigos HTTP |
| `src/middlewares/` | Autenticación, roles, validación, límite de solicitudes, clave de idempotencia y manejo de errores |
| `src/shared/` | Catálogo de errores, caché, eventos, correo, almacenamiento de imágenes y utilidades |
| `src/jobs/` | Liberación de reservas vencidas |

## Módulos

[![Los 16 módulos agrupados por área, con sus endpoints, stored procedures y dependencias](../../../diagramas/v1/backend-modulos.svg)](../../../diagramas/v1/backend-modulos.svg)

| Área | Módulos |
| :--- | :--- |
| Identidad | `auth`, `perfil`, `usuarios` |
| Catálogo e inventario | `catalogo`, `inventario`, `sucursales` |
| Compra | `carrito`, `cupones`, `checkout`, `pedidos` |
| Datos del cliente | `direcciones`, `tarjetas` |
| Gestión | `reportes`, `bitacora`, `configuracion`, `sistema` |

La ruta, los endpoints y los stored procedures de cada uno están en [Módulos del backend](../../../ESTRUCTURA.md#módulos-del-backend).

Antes de mover código, ten en cuenta estas dependencias:

- `perfil` y `usuarios` importan código interno de `auth`.
- `middlewares/authenticate.ts` y `shared/eventos/stream.ts`, que son código común, también dependen de `modules/auth`.
- Pedidos, checkout, catálogo y configuración invalidan la caché de reportes, aunque no se vea en sus imports.

---

## Cómo hacer cambios

### Agregar un endpoint a un módulo

1. **Base:** escribe el stored procedure en un script nuevo de `Database/scripts/`, con número 100 o mayor y que se pueda ejecutar varias veces.
2. **Entrada:** agrega el esquema en `<módulo>.schemas.ts` y los tipos en `<módulo>.types.ts`.
3. **Datos:** agrega en `<módulo>.repository.ts` la función que llama al stored procedure.
4. **Lógica:** agrega en `<módulo>.service.ts` la función que usa el repositorio. Si el cambio afecta a los reportes, invalida la caché después de que el stored procedure confirme.
5. **HTTP:** agrega la función en `<módulo>.controller.ts` y la ruta en `<módulo>.routes.ts`, con `authenticate`, `authorize` y `validate`. Las rutas fijas (`/estados`) van antes que las que llevan un parámetro (`/:id`).
6. **Documentación:** actualiza `Backend/API.md` y `src/docs/openapi.yaml`.
7. **Pruebas:** agrega las unitarias del servicio y del esquema, y una de integración.

### Otros cambios

| Cambio | Qué hacer |
| :--- | :--- |
| Módulo nuevo | Crea `src/modules/<módulo>/` con los archivos de cada capa y registra su router en `src/app.ts` |
| Error de negocio nuevo | `THROW 50xxx` en el stored procedure, su entrada en `src/shared/errors/codigos.ts` y una fila en el [catálogo de errores](../../../Backend/API.md#4-catálogo-de-códigos-de-error) |
| Cambio de tablas | Sigue [Cambios de esquema](../../../Database/README.md#cambios-de-esquema) |
| Pantalla nueva | Sigue la fila «Pantalla nueva» de [Dónde va cada cosa](../../../ESTRUCTURA.md#dónde-va-cada-cosa) |

## Pruebas

- **Unitarias:** `tests/unit/` repite la estructura de `src/`. Los servicios se prueban con el repositorio reemplazado por un doble mediante `vi.mock`.
- **Integración:** `tests/integration/` recorre la API completa contra SQL Server y Redis reales.

Los comandos están en [Pruebas e integración continua](../README.md#pruebas-e-integración-continua).

---

## Por qué se creó la versión 2

La versión 1 cumple todos los requisitos y sus límites son de mantenimiento, no de funcionamiento:

| Límite | Consecuencia |
| :--- | :--- |
| Los servicios importan directamente el repositorio, la caché, los eventos y el correo | Probar un servicio obliga a reemplazar módulos por su ruta, y las pruebas se rompen al mover archivos |
| Un caso de uso queda repartido en archivos que comparte con los demás casos del módulo | Cambiar «cancelar pedido» toca archivos que también usan los otros ocho endpoints de pedidos |
| Algunos módulos usan código interno de otros | Un cambio en `auth` puede afectar a `perfil` y `usuarios` |
| Las dependencias correctas se cuidan solo por convención | Nada avisa si alguien importa lo que no debe |

La [versión 2](../v2/README.md) resuelve estos puntos sin cambiar la API.
