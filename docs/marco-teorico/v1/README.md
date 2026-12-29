# Marco teórico: versión 1, módulos por capas

Conceptos detrás de la organización del backend en la rama `main`. Los conceptos comunes a todas las versiones, el glosario general y las fuentes están en el [marco teórico general](../README.md). Cómo se trabaja con esta estructura está en su [manual técnico](../../manual-tecnico/v1/README.md).

## Contenido

1. [Modularidad](#modularidad)
2. [Arquitectura por capas](#arquitectura-por-capas)
3. [Módulos primero, capas después](#módulos-primero-capas-después)
4. [Patrón repositorio](#patrón-repositorio)
5. [Dónde están las reglas de negocio](#dónde-están-las-reglas-de-negocio)
6. [Ventajas y límites](#ventajas-y-límites)
7. [Términos](#términos)

---

## Modularidad

Dividir un sistema en módulos lo hace más flexible, más fácil de entender y más rápido de desarrollar. Pero el beneficio depende del criterio con el que se divide: dos divisiones del mismo sistema pueden dar resultados muy distintos (Parnas, 1972).

Dos ideas ayudan a juzgar una división:

- **Cohesión:** qué tan relacionado está lo que vive dentro de un módulo. Conviene que sea alta.
- **Acoplamiento:** cuánto depende un módulo de otro. Conviene que sea bajo.

**En la versión 1** el criterio es el área del negocio: hay un módulo de pedidos, uno de inventario, uno de cupones. De los 16, solo `perfil` y `usuarios` dependen de otro (`auth`).

## Arquitectura por capas

Consiste en separar el sistema en tres partes: presentación, lógica del negocio y acceso a datos (Fowler, 2015). Cada una se puede entender y cambiar sin pensar en todas las demás a la vez.

**En la versión 1**, un módulo reparte esas partes en archivos:

| Capa | Archivos | Pregunta que responde |
| :--- | :--- | :--- |
| Presentación | `routes`, `schemas`, `controller` | ¿Qué llegó por HTTP y qué se responde? |
| Lógica | `service` | ¿Qué hay que hacer? |
| Datos | `repository` | ¿Con qué stored procedure se consulta o se guarda? |

Cada capa llama solo a la siguiente. El servicio no sabe que existe Express, y el repositorio no sabe quién pidió los datos. El enunciado exige esta separación (Grupo Pentandra, 2026).

## Módulos primero, capas después

Hay dos formas de combinar módulos y capas:

| Primer nivel de carpetas | Resultado |
| :--- | :--- |
| Capas: `controllers/`, `services/`, `repositories/` | Cada carpeta mezcla todas las áreas del negocio |
| Áreas del negocio: `pedidos/`, `inventario/`, `cupones/` | Cada carpeta contiene todo lo de su área, dividido en capas por dentro |

Cuando una capa crece demasiado, Fowler (2015) recomienda la segunda: un primer nivel de módulos orientados al dominio, con capas en su interior. Es la que usa la versión 1.

## Patrón repositorio

Un repositorio es un intermediario entre la lógica y el lugar donde están los datos: ofrece operaciones con nombre propio y oculta cómo se obtienen (Hieatt y Mee, 2003).

**En la versión 1** es una forma sencilla del patrón. `direccionesRepository.listar(idUsuario)` oculta el nombre del stored procedure y los tipos de sus parámetros. No representa una colección de objetos en memoria, como en la definición original, porque la lógica sobre los datos está en la base.

## Dónde están las reglas de negocio

En la arquitectura por capas clásica, las reglas viven en la capa de lógica. En ShopCart, las que protegen los datos están en los stored procedures: existencias, cupones, idempotencia y cambios de estado.

Hay dos razones. El enunciado exige que todo el acceso a datos pase por stored procedures. Además, evitar la sobreventa requiere comprobar y escribir dentro de la misma transacción, con la fila bloqueada.

Por eso la capa de servicio es delgada: coordina la caché, los avisos y el correo, y da forma a la respuesta.

---

## Ventajas y límites

| Ventaja | Límite |
| :--- | :--- |
| Es una estructura conocida: quien llega sabe dónde buscar | Un cambio pequeño toca un archivo en cada capa |
| Los 16 módulos siguen el mismo patrón | Los archivos de un módulo se comparten entre todos sus casos de uso, y crecen con cada uno |
| Separa HTTP, lógica y datos | La lógica importa directamente sus herramientas, así que para probarla hay que reemplazar módulos completos |
| Requiere pocas piezas y poca configuración | Nada impide romper la separación, salvo la disciplina de quien programa |

Estos límites no afectan lo que el sistema hace, sino lo que cuesta cambiarlo. Son el punto de partida de la [versión 2](../v2/README.md).

## Términos

| Término | Definición |
| :--- | :--- |
| Acoplamiento | Grado en que un módulo depende de otro |
| Capa | Parte del sistema con un tipo de responsabilidad |
| Cohesión | Grado en que los elementos de un módulo se relacionan entre sí |
| Módulo | Unidad del sistema que agrupa lo de un área y oculta sus detalles |
| Repositorio | Intermediario entre la lógica y los datos |

Las fuentes citadas están en [Referencias](../README.md#referencias).
