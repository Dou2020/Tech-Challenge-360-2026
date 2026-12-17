import { z } from 'zod';
import { esquemaId, textoObligatorio } from '../../../http/esquemas.js';

/** Coincide con @Motivo de SP_Pedidos_RegistrarDevolucion. */
const MAX_MOTIVO = 300;
/** Tope por línea de una devolución; el SP además la limita a vendido − devuelto. */
const MAX_CANTIDAD = 1_000_000;

export const devolucionBody = z.object({
  motivo: textoObligatorio(MAX_MOTIVO),
  lineas: z
    .array(
      z.object({
        idPedidoDetalle: esquemaId,
        cantidad: z
          .number({ error: 'Debe ser un entero mayor que 0.' })
          .int('Debe ser un entero mayor que 0.')
          .positive('Debe ser un entero mayor que 0.')
          .max(MAX_CANTIDAD, `Máximo ${MAX_CANTIDAD} unidades.`),
      }),
      { error: 'Debe ser una lista de líneas.' },
    )
    .min(1, 'Indica al menos una línea.'),
});

export type DevolucionBody = z.infer<typeof devolucionBody>;
