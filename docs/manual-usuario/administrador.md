# Manual del administrador

Cómo administrar el catálogo, los cupones, los usuarios y los reportes. También puedes hacer todo lo del operador: los pedidos y el inventario se explican en el [manual del operador](operador.md). Para iniciar sesión, cambiar tu contraseña o usar los filtros, consulta [la página principal](README.md).

## Contenido

1. [Preparar la tienda](#preparar-la-tienda)
2. [Ver las ventas: Dashboard](#ver-las-ventas-dashboard)
3. [Reportes](#reportes)
4. [Categorías](#categorías)
5. [Productos](#productos)
6. [Sucursales](#sucursales)
7. [Cupones](#cupones)
8. [Usuarios](#usuarios)
9. [Bitácora](#bitácora)
10. [Configuración](#configuración)
11. [¿Eliminar o desactivar?](#eliminar-o-desactivar)

---

## Preparar la tienda

Si empiezas de cero, este orden evita regresar a completar datos:

1. Revisa la [configuración](#configuración).
2. Crea las [categorías](#categorías).
3. Crea los [productos](#productos) con sus variantes e imágenes.
4. Crea las [sucursales](#sucursales) donde se puede recoger.
5. Crea las cuentas del [personal](#usuarios).
6. Crea los [cupones](#cupones), si vas a usarlos.

## Ver las ventas: Dashboard

Es la primera pantalla al entrar. Muestra los últimos 30 días; cambia **Desde** y **Hasta** para ver otro periodo.

![Dashboard con los indicadores de ventas y las gráficas por periodo, categoría y producto](capturas/administrador-dashboard.webp)

| Indicador | Qué cuenta |
| :--- | :--- |
| Ventas netas | Lo vendido, menos descuentos y devoluciones. No incluye el envío |
| Pedidos | Pedidos entregados, incluidos los que tuvieron una devolución parcial |
| Ticket promedio | Ventas netas divididas entre los pedidos |
| Unidades vendidas | Unidades entregadas, menos las devueltas |
| Envío cobrado | Lo que pagaron los clientes por el envío |
| Carritos abandonados | Carritos con productos que llevan horas sin actividad |

> Un pedido cuenta como venta solo cuando se entrega. Si un pedido reciente no aparece, revisa su estado.

Con **Agrupar ventas** eliges si la gráfica muestra días, semanas o meses. Al final de la página está el estado del sistema.

## Reportes

Muestra los mismos datos en tablas: ventas por periodo, ventas por categoría, productos más vendidos y carritos abandonados.

![Reportes de ventas por día y por categoría, con los botones para exportar a Excel y PDF](capturas/administrador-reportes.webp)

Para descargar uno, elige el periodo y presiona **Excel** o **PDF** en esa tabla. El archivo contiene lo mismo que ves en pantalla, y su nombre incluye las fechas.

---

## Categorías

Agrupan los productos y aparecen como filtro en la tienda. Presiona **Nueva categoría**, escribe el nombre y presiona **Crear categoría**.

Al desactivar una categoría, todos sus productos dejan de verse en la tienda. Vuelven a verse cuando la activas.

## Productos

Un producto agrupa sus **variantes**: las combinaciones que se venden, como talla M en negro. Cada variante tiene su propio código (SKU), precio y existencia.

### Crear un producto

1. En **Productos**, presiona **Nuevo producto**.
2. Escribe el nombre, elige la categoría y agrega una descripción.
3. Completa la primera variante: SKU, precio con IVA incluido, existencia inicial, talla y color.
4. Para agregar más, presiona **Agregar variante**.
5. Presiona **Crear producto**.
6. En la página que se abre, agrega las imágenes.

![Formulario de producto nuevo con su primera variante](capturas/administrador-producto-nuevo.webp)

El SKU no se puede repetir en toda la tienda. Si te falta una talla, un color u otra característica, presiona **Gestionar atributos** y créala ahí.

### Editar un producto

Presiona su nombre en la lista. La página tiene tres partes: datos, imágenes y variantes.

![Edición de un producto con sus datos, imágenes y variantes](capturas/administrador-producto-editar.webp)

**Imágenes.** Elige **Subir archivo** (JPEG, PNG o WebP, hasta 5 MB) o **Usar una URL**, y presiona **Agregar imagen**. Arrástralas para ordenarlas: la primera es la que se ve en el catálogo.

**Variantes.** Con **Editar** cambias el SKU, la talla y el color. Una variante no se elimina: se desactiva y deja de venderse.

**Existencia inicial.** Solo se escribe al crear la variante. Después no se cambia aquí, sino en [Inventario](operador.md#registrar-entradas-y-ajustes), para que quede registrado quién la cambió y por qué.

### Cambiar un precio

1. En la fila de la variante, presiona **Cambiar precio**.
2. Escribe el **Nuevo precio** y comprueba el cambio que aparece debajo.
3. Presiona **Cambiar precio**.

![Ventana para cambiar el precio, con el valor anterior y el nuevo](capturas/administrador-cambiar-precio.webp)

El precio nuevo se aplica de inmediato, también a los carritos sin pagar. Los pedidos ya hechos conservan el suyo.

## Sucursales

Son los lugares donde el cliente puede recoger su pedido. Presiona **Nueva sucursal**, completa los datos y presiona **Crear sucursal**. El cliente verá la dirección, el teléfono y el horario al pagar, así que mantenlos al día.

Una sucursal inactiva deja de ofrecerse. Los pedidos que ya la tenían no cambian.

---

## Cupones

1. En **Cupones**, presiona **Nuevo cupón**.
2. Completa los datos:

   | Campo | Qué escribir |
   | :--- | :--- |
   | Código | Lo que escribirá el cliente. Letras, números y guiones |
   | Tipo de descuento y Valor | Un porcentaje, o un monto fijo en quetzales |
   | Categoría | Déjala en «Todo el carrito», o elige una para limitar el descuento |
   | Monto mínimo | Compra mínima para usarlo |
   | Inicio y Fin | Cuándo se puede usar, en hora de Guatemala |
   | Límite total de usos | Cuántas veces se puede usar entre todos los clientes |
   | Límite de usos por cliente | Cuántas veces lo puede usar la misma persona |

3. Presiona **Crear cupón**.

![Formulario de cupón nuevo con porcentaje, categoría, monto mínimo, fechas y límites](capturas/administrador-cupon-nuevo.webp)

En la lista, el estado te dice si el cupón se puede usar:

| Estado | Significado |
| :--- | :--- |
| Vigente | Se puede usar |
| Próximo | Todavía no llega su fecha de inicio |
| Vencido | Ya pasó su fecha de fin |
| Agotado | Alcanzó su límite total |
| Inactivo | Lo desactivó un Administrador |

Presiona el código para editarlo o ver en qué pedidos se usó. Los pedidos cancelados no cuentan como uso.

## Usuarios

Aquí creas las cuentas del personal. Los clientes se registran solos.

1. Presiona **Nuevo usuario**.
2. Escribe el nombre, el apellido y el correo, y elige el **Rol**.
3. Presiona **Crear usuario**. La persona recibe un correo para crear su contraseña.

![Formulario de usuario nuevo y lista de usuarios con su rol y estado](capturas/administrador-usuarios.webp)

| Rol | Qué puede hacer |
| :--- | :--- |
| Operador | Pedidos e inventario |
| Administrador | Todo, incluido crear otros usuarios |

- **«Pendiente»** indica que la persona aún no crea su contraseña. Si el correo se perdió o venció, presiona **Reenviar invitación**.
- **Desactivar** cierra sus sesiones al instante y le impide entrar. Hazlo el mismo día en que alguien deja la empresa.
- Cambiar el rol también cierra sus sesiones: tendrá que volver a entrar.

No puedes desactivarte a ti mismo ni quitarte el rol de Administrador. Así la tienda nunca se queda sin uno.

> Comprueba el correo antes de crear la cuenta, porque después no se puede cambiar.

---

## Bitácora

Registra los cambios importantes: quién los hizo, cuándo y qué valor había antes. No se puede modificar.

![Bitácora con los filtros y el detalle de un cambio: valor anterior y nuevo de cada campo](capturas/administrador-bitacora.webp)

Presiona **Ver cambios** para comparar los valores. Para encontrar algo, filtra primero por **Módulo** y por fechas. Los campos **Entidad** y **Acción** solo encuentran el texto exacto, por ejemplo `Variante` o `MODIFICAR`.

| Quiero saber… | Filtra por |
| :--- | :--- |
| Quién cambió un precio | Módulo `Catalogo`, entidad `Variante` |
| Quién ajustó una existencia | Módulo `Inventario`, o abre el [kardex](operador.md#revisar-el-kardex) |
| Quién creó o desactivó una cuenta | Módulo `Usuarios` |

## Configuración

Cambia el valor y presiona **Guardar** en esa fila. Se aplica de inmediato y queda en la bitácora.

![Configuración con los cuatro parámetros del sistema](capturas/administrador-configuracion.webp)

| Parámetro | Qué controla | Ten en cuenta |
| :--- | :--- | :--- |
| HorasCarritoAbandonado | Horas sin actividad para contar un carrito como abandonado | Solo afecta los reportes |
| MinutosReserva | Minutos que se apartan los productos mientras el cliente paga | Con muy pocos, el cliente no alcanza a pagar; con demasiados, retiene productos que otro podría comprar |
| PorcentajeIVA | IVA que ya incluyen los precios | No cambia los precios: solo el desglose que se muestra |
| UmbralBajoStock | Existencia desde la que se avisa «Bajo stock» | Afecta el panel de Operación y el Inventario |

---

## ¿Eliminar o desactivar?

Desactivar oculta algo y se puede revertir. Eliminar es definitivo, y el sistema solo lo permite si no hay historial que dependa de ello. Ante la duda, desactiva.

| Elemento | Se puede eliminar si… |
| :--- | :--- |
| Categoría | No tiene productos ni cupones |
| Producto | Nunca se vendió ni tuvo existencia |
| Variante | No se elimina, solo se desactiva |
| Sucursal | Ningún pedido la usó |
| Cupón | Ningún pedido ni carrito lo tiene |
| Usuario | No se elimina, solo se desactiva |
