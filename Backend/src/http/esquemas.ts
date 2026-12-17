import { z } from 'zod';
import { TAMANO_PAGINA_MAXIMO } from '../nucleo/paginacion.js';

/** Máximo de un INT de SQL Server: un id mayor no existe y truncaría el parámetro. */
const INT_MAXIMO = 2_147_483_647;

/** Id de ruta o de query (`/productos/:id`, `?idCategoria=3`): entero positivo. */
export const esquemaId = z.coerce
  .number({ error: 'Debe ser un número entero positivo.' })
  .int('Debe ser un número entero positivo.')
  .positive('Debe ser un número entero positivo.')
  .max(INT_MAXIMO, 'Id fuera de rango.');

/** Params `{ id }` de las rutas `/:id`. */
export const paramsId = z.object({ id: esquemaId });

/** Texto obligatorio sin espacios sobrantes. */
export const textoObligatorio = (maximo: number) =>
  z.string().trim().min(1, 'Es obligatorio.').max(maximo, `Máximo ${maximo} caracteres.`);

/**
 * Texto opcional del body: ausente, null o vacío se guardan como NULL.
 * En un PUT, omitirlo borra el valor anterior.
 */
export const textoOpcional = (maximo: number) =>
  z.preprocess(
    (valor) => (typeof valor === 'string' && valor.trim() === '' ? null : valor),
    z
      .string()
      .trim()
      .max(maximo, `Máximo ${maximo} caracteres.`)
      .nullish()
      .transform((valor) => valor ?? null),
  );

/** Filtro de texto de un listado (`q`): vacío o ausente → sin filtro (undefined → NULL). */
export const filtroTexto = (maximo: number) =>
  z.preprocess(
    (valor) => (typeof valor === 'string' && valor.trim() === '' ? undefined : valor),
    z.string().trim().max(maximo, `Máximo ${maximo} caracteres.`).optional(),
  );

/**
 * Booleano de query string: solo "true" o "false". Ausente → undefined (el SP recibe NULL:
 * sin filtro). No usa z.coerce.boolean porque convertiría "false" en true.
 */
export const booleanoQuery = z
  .enum(['true', 'false'], { error: 'Debe ser true o false.' })
  .transform((valor) => valor === 'true')
  .optional();

/** Tipo, marca, titular y últimos 4 de una tarjeta (guardada o del pago); coinciden con los CHECK de TarjetaGuardada. */
export const TIPOS_TARJETA = ['CREDITO', 'DEBITO'] as const;
export const MARCAS_TARJETA = ['VISA', 'MASTERCARD', 'AMEX', 'OTRA'] as const;
const MAX_TITULAR_TARJETA = 150;

export const tipoTarjeta = z.enum(TIPOS_TARJETA, { error: 'Debe ser CREDITO o DEBITO.' });
export const marcaTarjeta = z.enum(MARCAS_TARJETA, {
  error: 'Debe ser VISA, MASTERCARD, AMEX u OTRA.',
});
export const titularTarjeta = textoObligatorio(MAX_TITULAR_TARJETA);
export const ultimos4Tarjeta = z
  .string({ error: 'Deben ser los 4 últimos dígitos de la tarjeta.' })
  .regex(/^\d{4}$/, 'Deben ser los 4 últimos dígitos de la tarjeta.');

/** Teléfono obligatorio de una dirección o sucursal. Mismo formato que el teléfono del registro. */
export const telefonoObligatorio = (maximo: number) =>
  textoObligatorio(maximo).regex(/^\+?[\d\s-]{8,20}$/, 'Teléfono inválido.');

/** Código postal de Guatemala: 5 dígitos (01001). Opcional. */
export const codigoPostalOpcional = (maximo: number) =>
  textoOpcional(maximo).refine(
    (valor) => valor === null || /^\d{5}$/.test(valor),
    'Debe tener 5 dígitos, por ejemplo 01001.',
  );

const esquemaInstante = z.iso.datetime({ offset: true });
const esquemaSoloFecha = z.iso.date();

/**
 * Filtro de fecha de un listado (`desde`, `hasta`): un día `YYYY-MM-DD` o un instante ISO 8601
 * con zona (`2026-11-01T15:30:00Z`, `2026-11-01T09:30:00-06:00`). Un instante sin zona se
 * rechaza porque sería ambiguo. Vacío o ausente → sin filtro. Se conserva como texto: la
 * conversión a instantes UTC la hace `rangoFechas`.
 */
export const filtroFecha = z.preprocess(
  (valor) => (typeof valor === 'string' && valor.trim() === '' ? undefined : valor),
  z
    .string()
    .trim()
    .refine(
      (valor) =>
        esquemaSoloFecha.safeParse(valor).success || esquemaInstante.safeParse(valor).success,
      {
        message: 'Usa una fecha YYYY-MM-DD o un instante ISO 8601 con zona (2026-11-01T15:30:00Z).',
      },
    )
    .optional(),
);

/**
 * Monto de entrada: string decimal no negativo con hasta 2 decimales y que quepa en
 * DECIMAL(12,2) ("149", "149.5", "149.00"). Se entrega como number para sql.Decimal(12, 2).
 */
export const esquemaMonto = z
  .string()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, 'Debe ser un monto con hasta 2 decimales, por ejemplo "149.00".')
  .transform(Number);

/**
 * Campos de query comunes a todos los listados (`page`, `pageSize`, `sort`).
 * Se mezclan con los filtros del endpoint: `z.object({ q: ..., ...camposPaginacion(['nombre'], 'nombre:asc') })`.
 */
export function camposPaginacion<const C extends string>(
  camposOrden: readonly [C, ...C[]],
  ordenPorDefecto: `${C}:${'asc' | 'desc'}`,
) {
  const permitidos = new Set(camposOrden.flatMap((campo) => [`${campo}:asc`, `${campo}:desc`]));
  return {
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(TAMANO_PAGINA_MAXIMO).default(20),
    sort: z
      .string()
      .refine((valor) => permitidos.has(valor), {
        message: `Usa campo:asc o campo:desc con uno de estos campos: ${camposOrden.join(', ')}.`,
      })
      .default(ordenPorDefecto),
  };
}
