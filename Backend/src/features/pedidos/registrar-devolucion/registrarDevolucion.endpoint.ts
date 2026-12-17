import type { Router } from 'express';
import { authorize } from '../../../http/middlewares/authorize.js';
import { validate } from '../../../http/middlewares/validate.js';
import { idSolicitante, validado } from '../../../http/peticion.js';
import { paramsPedido, type ParamsPedido } from '../compartido/pedido.schema.js';
import type { RegistrarDevolucion } from './registrarDevolucion.caso.js';
import { devolucionBody, type DevolucionBody } from './registrarDevolucion.schema.js';

/** POST /api/pedidos/:id/devoluciones (Operador y Administrador) → 201. */
export function registrarRegistrarDevolucion(
  router: Router,
  registrarDevolucion: RegistrarDevolucion,
): void {
  router.post(
    '/:id/devoluciones',
    authorize('Operador', 'Administrador'),
    validate({ params: paramsPedido, body: devolucionBody }),
    async (req, res) => {
      const { params, body } = validado<{ params: ParamsPedido; body: DevolucionBody }>(res);
      res.status(201).json(
        await registrarDevolucion({
          idSolicitante: idSolicitante(req),
          idPedido: params.id,
          motivo: body.motivo,
          lineas: body.lineas,
        }),
      );
    },
  );
}
