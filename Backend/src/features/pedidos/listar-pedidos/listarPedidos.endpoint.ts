import type { Router } from 'express';
import { authorize } from '../../../http/middlewares/authorize.js';
import { validate } from '../../../http/middlewares/validate.js';
import { idSolicitante, validado } from '../../../http/peticion.js';
import type { ListarPedidos } from './listarPedidos.caso.js';
import { listarPedidosQuery, type ListarPedidosQuery } from './listarPedidos.schema.js';

/** GET /api/pedidos: el Cliente ve los suyos; Operador y Administrador, todos. */
export function registrarListarPedidos(router: Router, listarPedidos: ListarPedidos): void {
  router.get(
    '/',
    authorize('Cliente', 'Operador', 'Administrador'),
    validate({ query: listarPedidosQuery }),
    async (req, res) => {
      const { query } = validado<{ query: ListarPedidosQuery }>(res);
      const { page, pageSize, sort, ...filtros } = query;
      res.json(
        await listarPedidos({
          idSolicitante: idSolicitante(req),
          filtros,
          paginacion: { page, pageSize, sort },
        }),
      );
    },
  );
}
