import type { Router } from 'express';
import { authorize } from '../../../http/middlewares/authorize.js';
import type { TransmisorEventos } from '../../../http/sse/transmitir.js';
import type { StreamPedidos } from './streamPedidos.caso.js';

/** GET /api/pedidos/stream: SSE de cambios en los pedidos; el Cliente solo recibe los suyos. */
export function registrarStreamPedidos(
  router: Router,
  filtroDe: StreamPedidos,
  transmitirEventos: TransmisorEventos,
): void {
  router.get('/stream', authorize('Cliente', 'Operador', 'Administrador'), async (req, res) => {
    await transmitirEventos(req, res, filtroDe(req.usuario!));
  });
}
