import { z } from 'zod';
import { esquemaId, filtroTexto } from '../../http/esquemas.js';
import { filtroFecha } from '../../http/esquemas.js';
import { rangoValido } from '../../nucleo/fechas.js';
import { camposPaginacion } from '../../http/esquemas.js';

export const listarBitacoraQuery = z
  .object({
    modulo: filtroTexto(50),
    entidad: filtroTexto(50),
    idRegistro: esquemaId.optional(),
    idUsuario: esquemaId.optional(),
    accion: filtroTexto(20),
    desde: filtroFecha,
    hasta: filtroFecha,
    ...camposPaginacion(['fecha', 'modulo', 'entidad', 'accion'], 'fecha:desc'),
  })
  .refine(({ desde, hasta }) => rangoValido(desde, hasta), {
    path: ['hasta'],
    message: 'Debe ser igual o posterior a desde.',
  });

export type ListarBitacoraQuery = z.infer<typeof listarBitacoraQuery>;
