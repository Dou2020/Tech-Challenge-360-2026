import type { Router } from 'express';
import { authorize } from '../../../http/middlewares/authorize.js';
import { validate } from '../../../http/middlewares/validate.js';
import { idSolicitante, validado } from '../../../http/peticion.js';
import { paramsPedido, type ParamsPedido } from '../compartido/pedido.schema.js';
import type { HistorialPedido } from './historialPedido.caso.js';

/** GET /api/pedidos/:id/historial. */
export function registrarHistorialPedido(router: Router, historialPedido: HistorialPedido): void {
  router.get(
    '/:id/historial',
    authorize('Cliente', 'Operador', 'Administrador'),
    validate({ params: paramsPedido }),
    async (req, res) => {
      const { params } = validado<{ params: ParamsPedido }>(res);
      res.json(await historialPedido({ idSolicitante: idSolicitante(req), idPedido: params.id }));
    },
  );
}
