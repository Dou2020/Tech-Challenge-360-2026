import { redis, redisDisponible } from '../../../infraestructura/redis/cliente.js';
import type { PuertosVerificarEstado } from './verificarEstado.caso.js';

/** Comprueba Redis con PING. */
export const redisSalud: PuertosVerificarEstado['redis'] = {
  disponible: () => redisDisponible(),
  verificar: () => redis.ping(),
};
