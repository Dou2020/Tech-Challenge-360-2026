import type { Router } from 'express';
import { authorize } from '../../../http/middlewares/authorize.js';
import { validate } from '../../../http/middlewares/validate.js';
import { idSolicitante, validado } from '../../../http/peticion.js';
import { paramsPedido, type ParamsPedido } from '../compartido/pedido.schema.js';
import type { CambiarEstado } from './cambiarEstado.caso.js';
import { cambiarEstadoBody, type CambiarEstadoBody } from './cambiarEstado.schema.js';

/** PATCH /api/pedidos/:id/estado (Operador y Administrador). */
export function registrarCambiarEstado(router: Router, cambiarEstado: CambiarEstado): void {
  router.patch(
    '/:id/estado',
    authorize('Operador', 'Administrador'),
    validate({ params: paramsPedido, body: cambiarEstadoBody }),
    async (req, res) => {
      const { params, body } = validado<{ params: ParamsPedido; body: CambiarEstadoBody }>(res);
      res.json(
        await cambiarEstado({
          idSolicitante: idSolicitante(req),
          idPedido: params.id,
          estado: body.estado,
          comentario: body.comentario,
        }),
      );
    },
  );
}
