import type { Router } from 'express';
import { authorize } from '../../../http/middlewares/authorize.js';
import { validate } from '../../../http/middlewares/validate.js';
import { idSolicitante, validado } from '../../../http/peticion.js';
import { paramsPedido, type ParamsPedido } from '../compartido/pedido.schema.js';
import type { CancelarPedido } from './cancelarPedido.caso.js';
import { cancelarBody, type CancelarBody } from './cancelarPedido.schema.js';

/** POST /api/pedidos/:id/cancelar. */
export function registrarCancelarPedido(router: Router, cancelarPedido: CancelarPedido): void {
  router.post(
    '/:id/cancelar',
    authorize('Cliente', 'Operador', 'Administrador'),
    validate({ params: paramsPedido, body: cancelarBody }),
    async (req, res) => {
      const { params, body } = validado<{ params: ParamsPedido; body: CancelarBody }>(res);
      res.json(
        await cancelarPedido({
          idSolicitante: idSolicitante(req),
          idPedido: params.id,
          motivo: body.motivo,
        }),
      );
    },
  );
}
