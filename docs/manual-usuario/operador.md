# Manual del operador

Cómo preparar pedidos, registrar devoluciones y mantener el inventario. Los Administradores usan estas mismas pantallas. Para iniciar sesión, cambiar tu contraseña o usar los filtros, consulta [la página principal del manual](README.md).

## Contenido

1. [Empezar el día: Operación](#empezar-el-día-operación)
2. [Encontrar un pedido](#encontrar-un-pedido)
3. [Avanzar un pedido](#avanzar-un-pedido)
4. [Cancelar un pedido](#cancelar-un-pedido)
5. [Registrar una devolución](#registrar-una-devolución)
6. [Consultar el inventario](#consultar-el-inventario)
7. [Registrar entradas y ajustes](#registrar-entradas-y-ajustes)
8. [Revisar el kardex](#revisar-el-kardex)
9. [Casos comunes](#casos-comunes)

---

## Empezar el día: Operación

Es la primera pantalla al entrar. Muestra lo que espera una acción:

![Panel de Operación con los pedidos por preparar, despachar y entregar, y las variantes por agotarse](capturas/operador-operacion.webp)

| Tarjeta | Qué debes hacer con esos pedidos |
| :--- | :--- |
| Por preparar | Reunir los productos |
| Por despachar | Enviarlos, o avisar que se pueden recoger |
| Por entregar | Confirmar que el cliente los recibió |
| Bajo stock | No son pedidos: son productos que conviene reponer |

**Ver pedidos** y **Ver inventario** abren la lista ya filtrada.

## Encontrar un pedido

Abre **Pedidos** en el menú. Puedes verlos de dos formas:

- **Lista:** para buscar por número, estado, fechas o cliente.
- **Tablero:** para ver los pedidos en columnas según su estado.

![Lista de pedidos con accesos rápidos, filtros y el estado de cada pedido](capturas/operador-pedidos-lista.webp)

En la lista, los botones **Por preparar**, **Por despachar** y **Por entregar** filtran con un clic. Presiona el número de un pedido para abrirlo.

Las dos vistas se actualizan solas cuando otra persona cambia un pedido o entra uno nuevo.

---

## Avanzar un pedido

Un pedido avanza en este orden, sin saltarse pasos ni regresar:

**Pagado** → **En preparación** → **Despachado** → **Entregado**

Cuando el cliente recoge en sucursal, «Despachado» significa que ya está listo para recoger.

### Desde el pedido

1. Abre el pedido.
2. Presiona el botón del siguiente estado, por ejemplo **Pasar a Despachado**.
3. Escribe un comentario, si hace falta. Queda en el historial, y el cliente puede leerlo.
4. Presiona **Confirmar cambio**.

![Detalle de un pedido con el botón para avanzar su estado, los productos y el historial](capturas/operador-pedido.webp)

### Desde el tablero

Toma la tarjeta por los puntos de su esquina, suéltala en la columna siguiente y presiona **Confirmar cambio**. También puedes usar la lista **Mover a…** de cada tarjeta, que es más cómoda en un teléfono.

![Tablero de pedidos con una columna por estado y la lista Mover a en cada tarjeta](capturas/operador-pedidos-tablero.webp)

> Lee la confirmación antes de aceptar. El tablero se desplaza solo cuando arrastras una tarjeta hacia el borde, y podrías soltarla en «Cancelado» sin querer. Si pregunta «¿Cancelar el pedido…?» y no era tu intención, elige **Mantener pedido**.

Si sueltas la tarjeta en una columna que no corresponde, no pasa nada.

## Cancelar un pedido

Solo se puede mientras esté en «Pagado» o «En preparación».

1. Abre el pedido y presiona **Cancelar pedido**.
2. Escribe el motivo. Es opcional, pero ayuda a entender después qué pasó.
3. Confirma con **Cancelar pedido**.

Los productos vuelven al inventario y el cliente recupera su cupón. No se puede deshacer.

## Registrar una devolución

Se registra cuando el pedido ya está entregado y tienes los productos de vuelta.

1. Abre el pedido y presiona **Registrar devolución**.
2. Escribe cuántas unidades se devuelven de cada producto. Deja vacíos los que no.
3. Escribe el motivo, que es obligatorio.
4. Presiona **Registrar devolución** y confirma.

![Formulario de devolución con las unidades por producto y el motivo](capturas/operador-devolucion.webp)

El sistema calcula el reembolso, regresa las unidades al inventario y cambia el estado a «Devuelto parcialmente» o «Devuelto». No se puede deshacer, así que revisa las cantidades.

> Las unidades devueltas quedan disponibles para la venta. Si alguna está dañada, registra después un [ajuste de salida](#registrar-entradas-y-ajustes).

---

## Consultar el inventario

Abre **Inventario** en el menú. Cada fila es una variante: un producto con su talla y color.

![Inventario con la existencia física, reservada y disponible de cada variante](capturas/operador-inventario.webp)

| Columna | Significado |
| :--- | :--- |
| Física | Unidades que hay en la bodega |
| Reservada | Unidades apartadas por clientes que están pagando |
| Disponible | Las que se pueden vender: física menos reservada |

- «Bajo stock» indica que quedan pocas. El límite aparece arriba de la tabla y lo define un Administrador.
- «Agotado» indica que no queda ninguna disponible.
- «Variante inactiva» y «Producto inactivo» no se venden, aunque tengan unidades.

Para ver solo lo que hay que reponer, elige **Solo bajo stock** en el filtro **Existencia**.

## Registrar entradas y ajustes

1. En la fila de la variante, presiona **Registrar movimiento**.
2. Elige el tipo:

   | Tipo de movimiento | Cuándo usarlo | Motivo |
   | :--- | :--- | :--- |
   | Entrada por compra | Llegó mercadería del proveedor | Opcional |
   | Ajuste de entrada | Hay más unidades de las registradas | Obligatorio |
   | Ajuste de salida | Hay menos, o alguna se dañó o se perdió | Obligatorio |

3. Escribe la cantidad, siempre en positivo. Debajo verás cómo quedaría la existencia.
4. Presiona **Registrar movimiento**.

![Ventana para registrar una entrada de 20 unidades, con la existencia resultante](capturas/operador-movimiento.webp)

No registres las ventas, las cancelaciones ni las devoluciones: el sistema las anota solo.

Un ajuste de salida no puede quitar unidades reservadas. Si se rechaza por eso, espera unos minutos: las reservas se liberan cuando el cliente paga o se le acaba el tiempo.

## Revisar el kardex

El kardex es el historial de una variante: qué entró, qué salió, cuándo, por qué y quién lo registró. Para abrirlo, presiona **Kardex** en su fila.

![Kardex de una variante con la cantidad, la existencia antes y después, el motivo y el usuario](capturas/operador-kardex.webp)

Los movimientos no se editan ni se borran. Para corregir un error, registra un ajuste en sentido contrario y explica el motivo. Por ejemplo, si anotaste 30 unidades y eran 20, registra un ajuste de salida de 10.

---

## Casos comunes

| Situación | Qué hacer |
| :--- | :--- |
| El conteo físico no coincide con el sistema | Revisa el kardex para encontrar la diferencia y registra un ajuste con el motivo |
| Al preparar un pedido falta un producto | Contacta al cliente. Si no quiere esperar, cancela el pedido. Después corrige la existencia con un ajuste de salida |
| Avancé un pedido por error | No se puede regresar. Si está en «En preparación» puedes cancelarlo; si no, avisa a un Administrador |
| El cliente quiere cancelar y ya se despachó | Espera a que esté entregado y registra una devolución |
| «El pedido ya no admite ese cambio» | Otra persona lo cambió antes. Revisa su estado actual |
| No encuentro el menú de productos o de reportes | Son del Administrador |
