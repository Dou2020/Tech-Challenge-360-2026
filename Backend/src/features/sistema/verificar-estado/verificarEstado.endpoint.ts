import type { Router } from 'express';
import type { VerificarEstado } from './verificarEstado.caso.js';

/** GET /api/health (público). Sin SQL Server la API no puede atender: 503 para el orquestador. */
export function registrarVerificarEstado(router: Router, verificarEstado: VerificarEstado): void {
  router.get('/health', async (_req, res) => {
    const estado = await verificarEstado();
    res.status(estado.sqlServer === 'up' ? 200 : 503).json(estado);
  });
}
