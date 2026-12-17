import { z } from 'zod';
import { esquemaId } from '../../../http/esquemas.js';

export const paramsPedido = z.object({ id: esquemaId });

export type ParamsPedido = z.infer<typeof paramsPedido>;
