import { z } from 'zod';
import { textoOpcional } from '../../../http/esquemas.js';

/** Las longitudes coinciden con los parámetros de SP_Pedidos_CambiarEstado. */
const MAX_COMENTARIO = 300;
const MAX_CODIGO_ESTADO = 30;

export const cambiarEstadoBody = z.object({
  estado: z
    .string({ error: 'Es obligatorio.' })
    .trim()
    .toUpperCase()
    .min(1, 'Es obligatorio.')
    .max(MAX_CODIGO_ESTADO, `Máximo ${MAX_CODIGO_ESTADO} caracteres.`),
  comentario: textoOpcional(MAX_COMENTARIO),
});

export type CambiarEstadoBody = z.infer<typeof cambiarEstadoBody>;
