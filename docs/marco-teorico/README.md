# Marco teórico de ShopCart

Conceptos en los que se apoya ShopCart, con su fuente y el lugar del sistema donde se aplican. Está escrito para quien evalúa o estudia el proyecto y quiere entender por qué se construyó así. Cómo instalarlo y operarlo está en el [manual técnico](../manual-tecnico/README.md).

## Versiones

Este documento reúne los conceptos comunes a todas las versiones. La teoría sobre cómo se organiza el código del backend cambia con cada una y está aparte:

| Versión | Implementación | Conceptos | Documento |
| :--- | :--- | :--- | :--- |
| 1 | Módulos por capas | Arquitectura por capas, modularidad y patrón repositorio | [v1/README.md](v1/README.md) |
| 2 | Slices con puertos y adaptadores | Vertical Slice, Clean Architecture, puertos y adaptadores, inyección de dependencias y migración gradual | [v2/README.md](v2/README.md) |

Una versión nueva agrega su carpeta y una fila en esta tabla. Las fuentes de todos los documentos están en [Referencias](#referencias).

## Contenido

1. [Problema](#problema)
2. [Comercio electrónico e inventario](#comercio-electrónico-e-inventario)
3. [Servicios web y REST](#servicios-web-y-rest)
4. [Bases de datos relacionales](#bases-de-datos-relacionales)
5. [Concurrencia e idempotencia](#concurrencia-e-idempotencia)
6. [Seguridad](#seguridad)
7. [Caché y mensajería con Redis](#caché-y-mensajería-con-redis)
8. [Interfaz web](#interfaz-web)
9. [Pruebas, contenedores e integración continua](#pruebas-contenedores-e-integración-continua)
10. [Glosario](#glosario)
11. [Referencias](#referencias)

---

## Problema

Una cadena de tiendas que solo vende en puntos físicos quiere abrir su tienda en línea. El enunciado (Grupo Pentandra, 2026) plantea preocupaciones que van más allá de mostrar un catálogo:

- No vender lo que no hay, aunque dos clientes compren la última unidad a la vez.
- Respetar el precio que el cliente vio al comprar.
- No cobrar dos veces si el cliente repite el pago.
- Saber quién cambió cada precio, existencia o pedido.

Son problemas de **integridad**, **concurrencia** y **trazabilidad**. Los conceptos de este documento son las herramientas con las que se resuelven.

---

## Comercio electrónico e inventario

Las definiciones de esta sección son las del enunciado (Grupo Pentandra, 2026).

**Producto, variante y SKU.** Un producto es un artículo del catálogo. Lo que se vende es su *variante*: una combinación concreta, como talla M y color negro, con precio y existencia propios. El SKU es el código único que la identifica. En ShopCart el precio y la existencia están en `Variante`, no en `Producto`.

**Kardex.** Es el historial de entradas, salidas y ajustes de existencia de cada variante. Permite explicar cualquier saldo: la existencia actual debe ser igual a la suma de sus movimientos. En ShopCart el kardex es inmutable, y un error se corrige con otro movimiento, no editando el anterior.

**Reserva de existencia.** Es un apartado temporal de unidades mientras el cliente paga. La existencia disponible es la física menos la reservada. Sin reserva, dos clientes podrían llegar al pago con la misma última unidad.

**Precio congelado.** El pedido guarda una copia del nombre, el SKU, el precio y el descuento del momento de la compra. No es un dato repetido: el precio de hoy y el precio al que se vendió son hechos distintos.

**Carrito abandonado.** Es un carrito con productos que lleva cierto tiempo sin actividad. Sirve para medir las ventas que no llegaron a cerrarse.

---

## Servicios web y REST

REST es un estilo de arquitectura para sistemas distribuidos que Fielding (2000) definió como un conjunto de restricciones. Una de las principales es la comunicación **sin estado**: cada petición del cliente debe incluir toda la información necesaria para entenderla.

HTTP aporta el significado de los métodos y de los códigos de estado (Fielding et al., 2022). Usarlos bien permite que un cliente sepa qué pasó sin leer el mensaje: 401 si falta identificarse, 403 si el rol no alcanza, 404 si no existe, 409 si hay un conflicto con el estado actual.

**En ShopCart:**

- Las rutas nombran recursos (`/api/pedidos/15`) y los métodos indican la acción.
- Cada petición lleva su token, y el servidor no guarda en memoria quién está conectado.
- Hay una excepción deliberada: la API consulta en Redis si la sesión sigue vigente. Se pierde algo de independencia a cambio de poder cerrar una sesión de inmediato.

El contrato completo está en [Backend/API.md](../../Backend/API.md).

---

## Bases de datos relacionales

### Modelo relacional y normalización

Codd (1970) propuso representar los datos como relaciones (tablas) y separar su significado de la forma en que se almacenan. En el mismo trabajo introdujo la idea de *forma normal*.

**Normalizar** es organizar los datos en tablas y relaciones según reglas que eliminan la redundancia y las dependencias inconsistentes (Microsoft, 2026b). Las tres primeras formas normales piden, en resumen:

1. Un solo valor por columna, sin grupos repetidos.
2. Que cada dato dependa de la clave completa.
3. Que no dependa de otra columna que no sea clave.

A veces se repite un dato a propósito, para proteger una regla o evitar un cálculo costoso. Es válido si se sabe por qué y quién lo mantiene al día.

**En ShopCart**, la mayoría de las tablas cumple la forma normal de Boyce-Codd. Las excepciones, con su motivo, están en [Normalización](../../Database/README.md#normalización).

### Integridad

Las restricciones hacen que la base rechace los datos inválidos sin importar de dónde vengan: llaves primarias y foráneas, `UNIQUE`, `NOT NULL` y `CHECK`.

**En ShopCart** las reglas críticas se validan dos veces. El stored procedure responde con un mensaje claro, y la restricción es la última barrera. Por ejemplo, un `CHECK` impide que la existencia reservada supere a la física, aunque un procedimiento tuviera un error. La lista está en [Reglas de integridad](../../Database/README.md#reglas-de-integridad-en-la-base).

### Transacciones

Una transacción es un grupo de operaciones que se trata como una sola unidad. Debe cumplir cuatro propiedades, conocidas como **ACID** (Microsoft, 2026g):

| Propiedad | Significado | Ejemplo en ShopCart |
| :--- | :--- | :--- |
| Atomicidad | Se hace todo o no se hace nada | Pedido, detalle, kardex, pago y uso del cupón se guardan juntos |
| Consistencia | Los datos cumplen las reglas al terminar | El total del pedido coincide con sus líneas |
| Aislamiento | Las transacciones simultáneas no se estorban | Dos pagos de la última unidad se atienden uno después del otro |
| Durabilidad | Lo confirmado no se pierde | Un pedido pagado sobrevive a un reinicio |

### Stored procedures

Son programas guardados en la base que reciben parámetros. Reducen el tráfico de red, y permiten que un usuario ejecute una operación sin tener permiso sobre las tablas (Microsoft, 2026f).

**En ShopCart** son el único acceso a los datos, como exige el enunciado. El login de la aplicación solo tiene permiso para ejecutarlos.

### Inyección SQL

Es un ataque que introduce código malicioso en textos que después se ejecutan como SQL. La defensa principal son los parámetros, que se tratan como valores y no como código (Microsoft, 2026e).

**En ShopCart** hay tres barreras: la API no contiene SQL, los parámetros llevan su tipo, y el login no puede leer ni escribir tablas directamente.

---

## Concurrencia e idempotencia

### Bloqueos y versiones de fila

Cuando varias transacciones usan los mismos datos, la base las coordina con bloqueos. Con el aislamiento `READ COMMITTED` basado en versiones de fila, cada consulta lee una versión consistente de los datos y no espera a quien está escribiendo (Microsoft, 2026g). En SQL Server esta opción viene desactivada y ShopCart la activa.

Leer una versión anterior no sirve para decidir si queda existencia: el dato podría estar cambiando en ese momento. Por eso, al reservar y al pagar, el procedimiento bloquea primero la fila de la variante y después comprueba.

### Interbloqueos

Un interbloqueo (*deadlock*) ocurre cuando dos o más tareas se bloquean de forma permanente, porque cada una retiene un recurso que la otra necesita. Acceder a los objetos siempre en el mismo orden reduce la probabilidad de que ocurra (Microsoft, 2026c).

**En ShopCart** cada área tiene un orden de bloqueo documentado. Las variantes de un pedido, por ejemplo, se bloquean una por una según su identificador. Está en [Patrón de los stored procedures que escriben](../../Database/README.md#patrón-de-los-stored-procedures-que-escriben).

### Idempotencia

Un método es idempotente si repetir la misma petición tiene en el servidor el mismo efecto que hacerla una vez. `GET`, `PUT` y `DELETE` lo son por definición (Fielding et al., 2022); `POST` no.

Pagar es un `POST`, y es justo la operación que no debe repetirse. La solución es que el cliente envíe una **clave de idempotencia**: un valor único con el que el servidor reconoce los reintentos. Hay una propuesta para estandarizar el header `Idempotency-Key`, que todavía es un borrador (Jena et al., 2026).

**En ShopCart**, repetir el pago con la misma clave devuelve el pedido ya creado. Si la clave llega con otro contenido, se rechaza, porque sería un error del cliente y no un reintento.

---

## Seguridad

### Contraseñas

Una contraseña no se guarda: se guarda el resultado de una función de *hash*, que no se puede revertir. Para contraseñas conviene una función lenta y que use mucha memoria, así probar millones de combinaciones resulta caro.

Argon2 es una función de este tipo, y su variante Argon2id es la que toda implementación debe incluir (Biryukov et al., 2021). OWASP (s. f.-b) la recomienda para guardar contraseñas.

**En ShopCart** se usa Argon2id con 64 MiB de memoria, 3 iteraciones y 4 hilos. Son la memoria, las iteraciones y el paralelismo de la segunda opción recomendada en el RFC 9106.

### Tokens de acceso y de renovación

Un **JWT** es un formato compacto para transmitir afirmaciones entre dos partes, como quién es el usuario y cuándo vence el token (Jones et al., 2015). El servidor comprueba su firma sin consultar la base. Su debilidad es que vale hasta que vence, aunque lo roben.

Por eso se combinan dos tokens: uno de acceso, de corta duración, y uno de renovación, más largo. La **rotación** consiste en entregar un token de renovación nuevo en cada uso e invalidar el anterior. Si alguien presenta uno invalidado, hubo un robo. Como no se puede saber quién es el legítimo, se revoca el token activo (Lodderstedt et al., 2025).

**En ShopCart** el token de acceso dura 15 minutos y el de renovación 7 días. Reutilizar uno ya rotado cierra la sesión completa.

### Control de acceso

Son dos preguntas distintas, y hacen falta las dos respuestas:

| Pregunta | Concepto | En ShopCart |
| :--- | :--- | :--- |
| ¿Este usuario puede hacer esto? | **Control por roles**: los permisos se asignan a roles y los roles a usuarios (National Institute of Standards and Technology [NIST], 2026) | Cliente, Operador y Administrador; un rol sin permiso recibe 403 |
| ¿Este dato es suyo? | **Autorización a nivel de objeto**: sin ella, basta cambiar el identificador de la petición para ver datos ajenos (OWASP, 2023) | La identidad sale del token, nunca de la petición; un pedido ajeno responde 404 |

### Límite de solicitudes

El código 429 indica que se enviaron demasiadas solicitudes en un tiempo dado, y puede incluir `Retry-After` con el tiempo de espera (Nottingham y Fielding, 2012). **En ShopCart** limita los intentos por IP en el inicio de sesión, el registro y la recuperación de contraseña. Además, una cuenta se bloquea tras varios intentos fallidos.

### Fallar de forma segura

Un mecanismo de seguridad que falla debe comportarse igual que si negara la operación (OWASP, s. f.-a).

**En ShopCart** la respuesta depende de lo que está en juego. Si Redis no responde:

- **La autenticación niega el acceso** (*fail-closed*): no puede comprobar si un token fue revocado, así que responde 503.
- **La caché deja pasar** (*fail-open*): leer de la base es más lento, pero no es un riesgo.

### Orígenes cruzados (CORS)

CORS es un mecanismo basado en headers con el que un servidor indica qué otros orígenes pueden leer sus recursos desde un navegador (MDN, 2026). **En ShopCart** solo se acepta el origen del sitio.

---

## Caché y mensajería con Redis

**Caché bajo demanda (*cache-aside*).** La aplicación busca el dato en la caché. Si no está, lo lee de la base y lo guarda para la próxima vez. Al modificarlo, escribe primero en la base y después invalida la copia (Microsoft, 2026a). El orden importa: invalidar antes permitiría guardar de nuevo el valor viejo.

ShopCart lo aplica a los reportes y al catálogo público. La existencia disponible nunca se guarda en caché, porque un dato atrasado llevaría a prometer algo que no hay.

**Publicación y suscripción.** Quien publica un evento lo envía a un intermediario, que lo reparte a los interesados sin que se conozcan entre sí (Microsoft, 2026d). En Redis, cada mensaje se entrega como máximo una vez: si nadie escucha, se pierde (Redis, s. f.).

Por eso, en ShopCart el aviso solo dice «este pedido cambió», y la pantalla vuelve a pedir los datos a la API. Si se pierde un aviso, no se pierde información.

**Eventos enviados por el servidor.** *Server-Sent Events* permite que un servidor envíe datos a una página por una conexión HTTP abierta (WHATWG, 2026). Es más simple que una conexión en ambos sentidos cuando solo el servidor necesita hablar, como en el tablero de pedidos.

---

## Interfaz web

**Aplicación de una sola página.** Carga un único documento y actualiza su contenido con JavaScript, sin recargar la página completa (MDN, 2025).

**Componentes.** La interfaz se divide en piezas, y cada una debería ocuparse de una sola cosa (React, s. f.). El **diseño atómico** ordena esas piezas en cinco niveles: átomos, moléculas, organismos, plantillas y páginas (Frost, 2016). Las carpetas de `components/`, `templates/` y `pages/` siguen esos niveles.

**Estado del servidor.** Los datos que vienen de la API son distintos del estado propio de la interfaz: viven en otro lugar, otras personas pueden cambiarlos y se desactualizan (TanStack, s. f.). ShopCart los maneja con una librería dedicada, que se encarga de la carga, los errores y la actualización.

---

## Pruebas, contenedores e integración continua

**Pirámide de pruebas.** Conviene tener muchas pruebas pequeñas y rápidas, y menos pruebas que recorran todo el sistema (Fowler, 2012). ShopCart se aparta de esa proporción en el backend: tiene casi tantas pruebas de integración como unitarias, porque las reglas críticas están en la base de datos y solo se comprueban contra una real.

**Dependencias reales en las pruebas.** Testcontainers (s. f.) es una librería que levanta en contenedores los servicios que una prueba necesita. Con ella, las pruebas de integración usan SQL Server y Redis verdaderos en lugar de simulaciones.

**Preparar, actuar, comprobar.** Cada prueba nueva separa la preparación de los datos, la única acción que se prueba y la verificación del resultado. Así, cuando una falla, se sabe qué se rompió.

**Contenedores.** Un contenedor es un proceso aislado que incluye lo que necesita para funcionar (Irwin, 2026). Hace que el sistema corra igual en cualquier máquina, y es lo que permite instalar ShopCart con un solo comando.

**Integración continua.** Es la práctica de integrar los cambios de cada integrante con frecuencia, al menos a diario, y comprobar cada integración de forma automática (Fowler, 2024a). En ShopCart, cada cambio que llega a la rama principal pasa por la revisión de tipos, el análisis estático y todas las pruebas.

---

## Glosario

| Término | Definición |
| :--- | :--- |
| ACID | Atomicidad, consistencia, aislamiento y durabilidad: las propiedades de una transacción |
| Caché | Copia temporal de un dato para responder más rápido |
| Clave de idempotencia | Valor único que permite reconocer una petición repetida |
| *Fail-closed* / *fail-open* | Negar o permitir la operación cuando falla un componente |
| Hash | Resultado de una función que no se puede revertir |
| Interbloqueo | Tareas que se bloquean entre sí y ninguna puede avanzar |
| JWT | Formato de token firmado que transmite la identidad del usuario |
| Kardex | Historial de movimientos de existencia por variante |
| Reserva | Apartado temporal de unidades durante el checkout |
| Rotación | Cambiar el token de renovación en cada uso |
| SKU | Código único de una variante |
| SSE | Eventos que el servidor envía por una conexión HTTP abierta |
| Stored procedure | Programa guardado en la base de datos que recibe parámetros |
| Variante | Combinación vendible de un producto, como talla y color |

Los términos de arquitectura están en el documento de cada versión.

---

## Referencias

En formato APA 7. Todas se consultaron el 28 de diciembre de 2026. Las de documentación en línea se actualizan con frecuencia, y su contenido puede cambiar después de esa fecha.

- ArchUnit. (s. f.). *Unit test your Java architecture*. <https://www.archunit.org/>
- Biryukov, A., Dinu, D., Khovratovich, D. y Josefsson, S. (2021). *Argon2 memory-hard function for password hashing and proof-of-work applications* (RFC 9106). RFC Editor. <https://www.rfc-editor.org/rfc/rfc9106.html>
- Bogard, J. (2018, 19 de abril). *Vertical slice architecture*. <https://www.jimmybogard.com/vertical-slice-architecture/>
- Cockburn, A. (2005). *Hexagonal architecture* (HaT Technical Report 2005.02). <https://alistair.cockburn.us/hexagonal-architecture>
- Codd, E. F. (1970). A relational model of data for large shared data banks. *Communications of the ACM, 13*(6), 377–387. <https://doi.org/10.1145/362384.362685>
- Fielding, R. T. (2000). *Architectural styles and the design of network-based software architectures* [Tesis doctoral, University of California, Irvine]. <https://ics.uci.edu/~fielding/pubs/dissertation/top.htm>
- Fielding, R., Nottingham, M. y Reschke, J. (Eds.). (2022). *HTTP semantics* (RFC 9110). RFC Editor. <https://www.rfc-editor.org/rfc/rfc9110.html>
- Fowler, M. (2004, 23 de enero). *Inversion of control containers and the dependency injection pattern*. <https://martinfowler.com/articles/injection.html>
- Fowler, M. (2012, 1 de mayo). *Test pyramid*. <https://martinfowler.com/bliki/TestPyramid.html>
- Fowler, M. (2015, 26 de agosto). *Presentation domain data layering*. <https://martinfowler.com/bliki/PresentationDomainDataLayering.html>
- Fowler, M. (2024a, 18 de enero). *Continuous integration*. <https://martinfowler.com/articles/continuousIntegration.html>
- Fowler, M. (2024b, 22 de agosto). *Strangler fig*. <https://martinfowler.com/bliki/StranglerFigApplication.html>
- Frost, B. (2016). *Atomic design*. <https://atomicdesign.bradfrost.com/chapter-2/>
- Grupo Pentandra. (2026). *Tech Challenge 360: Reto ShopCart* [Enunciado del proyecto, no publicado].
- Hieatt, E. y Mee, R. (2003). *Repository*. En M. Fowler, *Catalog of patterns of enterprise application architecture*. <https://martinfowler.com/eaaCatalog/repository.html>
- Irwin, M. (2026, 21 de octubre). *What is a container?* Docker. <https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/>
- Jena, J., Dalal, S. y Tishkin, D. (2026). *The Idempotency-Key HTTP header field* (draft-ietf-httpapi-idempotency-key-header-09) [Borrador en elaboración]. IETF. <https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/>
- Jones, M., Bradley, J. y Sakimura, N. (2015). *JSON Web Token (JWT)* (RFC 7519). RFC Editor. <https://www.rfc-editor.org/rfc/rfc7519.html>
- Lodderstedt, T., Bradley, J., Labunets, A. y Fett, D. (2025). *Best current practice for OAuth 2.0 security* (RFC 9700). RFC Editor. <https://www.rfc-editor.org/rfc/rfc9700.html>
- Martin, R. C. (2012, 13 de agosto). *The clean architecture*. <https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html>
- MDN. (2025, 11 de julio). *SPA (Single-page application)*. <https://developer.mozilla.org/en-US/docs/Glossary/SPA>
- MDN. (2026, 28 de octubre). *Cross-origin resource sharing (CORS)*. <https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS>
- Microsoft. (2026a). *Cache-aside pattern*. Azure Architecture Center. <https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside>
- Microsoft. (2026b). *Database normalization description*. <https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description>
- Microsoft. (2026c). *Deadlocks guide*. <https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-deadlocks-guide>
- Microsoft. (2026d). *Publisher-subscriber pattern*. Azure Architecture Center. <https://learn.microsoft.com/en-us/azure/architecture/patterns/publisher-subscriber>
- Microsoft. (2026e). *SQL injection*. <https://learn.microsoft.com/en-us/sql/relational-databases/security/sql-injection>
- Microsoft. (2026f). *Stored procedures (Database Engine)*. <https://learn.microsoft.com/en-us/sql/relational-databases/stored-procedures/stored-procedures-database-engine>
- Microsoft. (2026g). *Transaction locking and row versioning guide*. <https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide>
- National Institute of Standards and Technology. (2026). *Role based access control* [Proyecto archivado]. Computer Security Resource Center. <https://csrc.nist.gov/projects/role-based-access-control>
- Nottingham, M. y Fielding, R. (2012). *Additional HTTP status codes* (RFC 6585). RFC Editor. <https://www.rfc-editor.org/rfc/rfc6585.html>
- OWASP. (s. f.-a). *Fail securely*. <https://community.owasp.org/Fail_securely>
- OWASP. (s. f.-b). *Password storage cheat sheet*. <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>
- OWASP. (2023). *API1:2023 Broken object level authorization*. <https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization>
- Parnas, D. L. (1972). On the criteria to be used in decomposing systems into modules. *Communications of the ACM, 15*(12), 1053–1058. <https://doi.org/10.1145/361598.361623>
- React. (s. f.). *Thinking in React*. <https://react.dev/learn/thinking-in-react>
- Redis. (s. f.). *Redis Pub/Sub*. <https://redis.io/docs/latest/develop/pubsub/>
- Seemann, M. (2011, 28 de julio). *Composition root*. <https://blog.ploeh.dk/2011/07/28/CompositionRoot/>
- TanStack. (s. f.). *Overview* [Documentación de TanStack Query]. <https://tanstack.com/query/latest/docs/framework/react/overview>
- Testcontainers. (s. f.). *Getting started*. <https://testcontainers.com/getting-started/>
- WHATWG. (2026). *HTML living standard: Server-sent events*. <https://html.spec.whatwg.org/multipage/server-sent-events.html>
