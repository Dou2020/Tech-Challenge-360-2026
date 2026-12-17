import type { Router } from 'express';
import { authorize } from '../../../http/middlewares/authorize.js';
import { validate } from '../../../http/middlewares/validate.js';
import { idSolicitante, validado } from '../../../http/peticion.js';
import { paramsPedido, type ParamsPedido } from '../compartido/pedido.schema.js';
import type { ListarDevoluciones } from './listarDevoluciones.caso.js';

/** GET /api/pedidos/:id/devoluciones. */
export function registrarListarDevoluciones(
  router: Router,
  listarDevoluciones: ListarDevoluciones,
): void {
  router.get(
    '/:id/devoluciones',
    authorize('Cliente', 'Operador', 'Administrador'),
    validate({ params: paramsPedido }),
    async (req, res) => {
      const { params } = validado<{ params: ParamsPedido }>(res);
      res.json(
        await listarDevoluciones({ idSolicitante: idSolicitante(req), idPedido: params.id }),
      );
    },
  );
}
