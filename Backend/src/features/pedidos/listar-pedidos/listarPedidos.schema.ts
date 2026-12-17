import { z } from 'zod';
import { camposPaginacion, esquemaId, filtroFecha, filtroTexto } from '../../../http/esquemas.js';
import { rangoValido } from '../../../nucleo/fechas.js';

/** Las longitudes coinciden con los parámetros de SP_Pedidos_Listar. */
const MAX_CODIGO_ESTADO = 30;
const MAX_NUMERO = 50;

export const listarPedidosQuery = z
  .object({
    estado: z.preprocess(
      (valor) => (typeof valor === 'string' && valor.trim() === '' ? undefined : valor),
      z
        .string()
        .trim()
        .toUpperCase()
        .max(MAX_CODIGO_ESTADO, `Máximo ${MAX_CODIGO_ESTADO} caracteres.`)
        .regex(/^[A-Z_]+$/, 'Usa el código del estado, por ejemplo EN_PREPARACION.')
        .optional(),
    ),
    idCliente: esquemaId.optional(),
    desde: filtroFecha,
    hasta: filtroFecha,
    q: filtroTexto(MAX_NUMERO),
    ...camposPaginacion(['fechaCreacion', 'total'], 'fechaCreacion:desc'),
  })
  .refine(({ desde, hasta }) => rangoValido(desde, hasta), {
    path: ['hasta'],
    message: 'Debe ser igual o posterior a desde.',
  });

export type ListarPedidosQuery = z.infer<typeof listarPedidosQuery>;
