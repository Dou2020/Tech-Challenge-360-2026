import type { Router } from 'express';
import { authorize } from '../../../http/middlewares/authorize.js';
import { validate } from '../../../http/middlewares/validate.js';
import { idSolicitante, validado } from '../../../http/peticion.js';
import { paramsPedido, type ParamsPedido } from '../compartido/pedido.schema.js';
import type { ObtenerPedido } from './obtenerPedido.caso.js';

/** GET /api/pedidos/:id. Un pedido ajeno es 404 para el Cliente (lo decide el SP). */
export function registrarObtenerPedido(router: Router, obtenerPedido: ObtenerPedido): void {
  router.get(
    '/:id',
    authorize('Cliente', 'Operador', 'Administrador'),
    validate({ params: paramsPedido }),
    async (req, res) => {
      const { params } = validado<{ params: ParamsPedido }>(res);
      res.json(await obtenerPedido({ idSolicitante: idSolicitante(req), idPedido: params.id }));
    },
  );
}
