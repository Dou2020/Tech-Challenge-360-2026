import { Router } from 'express';
import type { PuertosComunes } from '../../nucleo/puertos/index.js';
import { crearVerificarEstado } from './verificar-estado/verificarEstado.caso.js';
import { registrarVerificarEstado } from './verificar-estado/verificarEstado.endpoint.js';
import { redisSalud } from './verificar-estado/verificarEstado.redis.js';
import { sqlServerSalud } from './verificar-estado/verificarEstado.sp.js';

/** Feature sistema, montada en /api: GET /api/health. */
export function crearSistema(puertos: PuertosComunes): { routes: Router } {
  const routes = Router();
  registrarVerificarEstado(
    routes,
    crearVerificarEstado({
      sqlServer: sqlServerSalud,
      redis: redisSalud,
      registro: puertos.registro,
      reloj: puertos.reloj,
    }),
  );
  return { routes };
}
