import { z } from 'zod';
import { textoOpcional } from '../../../http/esquemas.js';

/** Coincide con @Motivo de SP_Pedidos_Cancelar. */
const MAX_MOTIVO = 300;

/** Sin body se acepta como {}: el motivo es opcional. */
export const cancelarBody = z
  .object({ motivo: textoOpcional(MAX_MOTIVO) })
  .default({ motivo: null });

export type CancelarBody = z.infer<typeof cancelarBody>;
