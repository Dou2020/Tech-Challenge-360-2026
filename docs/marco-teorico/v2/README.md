# Marco teórico: versión 2, slices con puertos y adaptadores

Conceptos detrás de la nueva organización del backend en la rama `develop`. Los conceptos comunes a todas las versiones, el glosario general y las fuentes están en el [marco teórico general](../README.md). Cómo se trabaja con esta estructura y qué parte ya se migró está en su [manual técnico](../../manual-tecnico/v2/README.md).

## Contenido

1. [Qué problema resuelve](#qué-problema-resuelve)
2. [Vertical Slice](#vertical-slice)
3. [Clean Architecture](#clean-architecture)
4. [Puertos y adaptadores](#puertos-y-adaptadores)
5. [Inyección de dependencias y raíz de composición](#inyección-de-dependencias-y-raíz-de-composición)
6. [Pruebas de arquitectura](#pruebas-de-arquitectura)
7. [Migración gradual](#migración-gradual)
8. [Comparación con la versión 1](#comparación-con-la-versión-1)
9. [Términos](#términos)

---

## Qué problema resuelve

La [versión 1](../v1/README.md#ventajas-y-límites) funciona, pero cambiarla tiene dos costos. Un caso de uso está repartido en archivos que comparte con otros, y su lógica depende directamente de SQL Server y Redis.

La versión 2 combina dos ideas, una para cada costo:

| Costo | Idea | Qué aporta |
| :--- | :--- | :--- |
| Un cambio toca archivos compartidos | Vertical Slice | Todo lo de un caso de uso está junto |
| La lógica depende de la tecnología | Clean Architecture, con puertos y adaptadores | La lógica depende de interfaces |

## Vertical Slice

En lugar de dividir el sistema en capas horizontales, se divide en cortes verticales: cada uno contiene todo lo que necesita una petición, desde la entrada hasta los datos. La regla es reducir el acoplamiento entre cortes y aumentarlo dentro de cada uno (Bogard, 2018).

El criterio es agrupar lo que cambia junto. Al modificar «cancelar pedido» suelen cambiar a la vez su entrada, su lógica y su acceso a datos, y casi nunca los de «listar pedidos».

**En la versión 2**, `features/pedidos/cancelar-pedido/` reúne los cuatro archivos del caso. Lo que usan dos o más casos va en `compartido/`, y una feature nunca importa otra.

## Clean Architecture

Organiza el código en círculos: en el centro, las reglas del negocio; en el exterior, los detalles técnicos. Su **regla de dependencias** dice que las dependencias del código solo pueden apuntar hacia adentro. Nada de un círculo interior puede conocer algo de uno exterior (Martin, 2012).

La consecuencia práctica es que lo más estable no depende de lo que más cambia. Reemplazar una librería no debería obligar a tocar la lógica.

**En la versión 2:**

| Círculo | Dónde está |
| :--- | :--- |
| Núcleo | `nucleo/`: errores, tipos, funciones puras e interfaces |
| Casos de uso | Archivos `.caso.ts` |
| Adaptadores | Archivos `.endpoint.ts`, `.schema.ts`, `.sp.ts` y `.redis.ts` |
| Detalles técnicos | `infraestructura/`, Express, SQL Server y Redis |

El centro es delgado a propósito. Las reglas que protegen los datos siguen en los stored procedures, y copiarlas en TypeScript crearía dos versiones de la misma regla.

## Puertos y adaptadores

La arquitectura hexagonal busca que una aplicación se pueda desarrollar y probar aislada de los dispositivos y las bases de datos con los que trabajará (Cockburn, 2005). Lo logra con dos piezas:

- **Puerto:** lo que la aplicación necesita u ofrece, descrito sin mencionar ninguna tecnología.
- **Adaptador:** la pieza que conecta ese puerto con una tecnología concreta.

**En la versión 2**, el caso «cancelar pedido» declara un puerto con la operación `cancelar`. El adaptador `cancelarPedido.sp.ts` lo implementa con `SP_Pedidos_Cancelar`, y en las pruebas lo implementa una función falsa. El caso de uso no nota la diferencia.

Aquí se **invierte la dependencia**. Al ejecutarse, la lógica llama a la base; en el código, es el adaptador el que depende de la interfaz que define la lógica.

## Inyección de dependencias y raíz de composición

Si un caso de uso no crea sus adaptadores, alguien debe entregárselos. La **inyección de dependencias** consiste en que un objeto aparte arme las piezas y entregue a cada una la implementación que necesita (Fowler, 2004).

El lugar donde se arma todo se llama **raíz de composición**. Debe ser, de preferencia, un único punto de la aplicación (Seemann, 2011).

**En la versión 2** no hace falta una librería para esto, porque basta con funciones:

```ts
const cancelarPedido = crearCancelarPedido({ pedidos: cancelarPedidoSp, avisos });
```

`contenedor.ts` crea los puertos comunes, y el `*.modulo.ts` de cada feature arma sus casos. Son los únicos lugares que conocen a la vez las interfaces y sus implementaciones.

## Pruebas de arquitectura

Una regla de arquitectura que solo está escrita se rompe con el tiempo. Herramientas como ArchUnit (s. f.) la convierten en una prueba: revisan el código de un proyecto Java y fallan si alguna dependencia no está permitida.

**En la versión 2** se aplica la misma idea en TypeScript. `arquitectura.test.ts` lee todos los imports y comprueba la regla de dependencias. Corre con las demás pruebas unitarias, así que el error aparece antes de integrar el cambio.

## Migración gradual

Reescribir un sistema completo de una vez es arriesgado: durante mucho tiempo no hay nada que entregar, y los errores aparecen todos juntos. Fowler (2024b) propone un reemplazo gradual, que llama *strangler fig* por la higuera que crece alrededor de un árbol hasta ocupar su lugar. Lo nuevo empieza pequeño, convive con lo anterior y lo sustituye poco a poco.

**En la versión 2** se migra un grupo de módulos por fase. Tres condiciones lo hacen seguro:

- **La API no cambia**, así que el frontend no se entera.
- **Los módulos viejos y los nuevos conviven**, porque comparten la misma base.
- **Las pruebas de integración son las mismas** antes y después. Si pasan, el comportamiento se conserva.

---

## Comparación con la versión 1

| Criterio | Versión 1 | Versión 2 |
| :--- | :--- | :--- |
| Se agrupa por | Área y tipo de responsabilidad | Caso de uso |
| Archivos que toca un cambio | Los de cada capa, compartidos con otros casos | Los del caso |
| La lógica depende de | Implementaciones | Interfaces |
| Probar la lógica | Hay que reemplazar módulos por su ruta | Se entregan funciones falsas como parámetro |
| Cuidado de la estructura | Convención | Prueba automática |
| Cantidad de archivos | Menor | Mayor |
| Curva de aprendizaje | Baja: es una estructura muy conocida | Media: hay que entender puertos y composición |

**Cuándo conviene cada una.** La versión 1 es suficiente para un sistema pequeño o con pocos cambios. La versión 2 cuesta más al inicio, y lo recupera cuando el sistema crece, cambia seguido o lo mantienen varias personas. En una consulta sencilla su estructura parece excesiva; se acepta a cambio de que todos los casos se lean igual.

## Términos

| Término | Definición |
| :--- | :--- |
| Adaptador | Pieza que conecta un puerto con una tecnología concreta |
| Caso de uso | Una operación completa que el sistema ofrece, como cancelar un pedido |
| Inversión de dependencias | Hacer que el detalle técnico dependa de una interfaz que define la lógica |
| Inyección de dependencias | Entregar a una pieza lo que necesita en lugar de que lo cree |
| Puerto | Interfaz que describe lo que la lógica necesita, sin mencionar tecnología |
| Raíz de composición | Lugar único donde se conectan las piezas |
| Regla de dependencias | Las dependencias del código solo apuntan hacia el centro |
| *Slice* | Corte vertical con todo lo que necesita un caso de uso |

Las fuentes citadas están en [Referencias](../README.md#referencias).
