import { Router } from 'express';
import { authenticate } from '../compat.js';
import { authorize } from '../../http/middlewares/authorize.js';
import { validate } from '../../http/middlewares/validate.js';
import { paramsId } from '../../http/esquemas.js';
import { direccionesController as c } from './direcciones.controller.js';
import { direccionBody } from './direcciones.schemas.js';

/**
 * Montado en /api/direcciones. Solo Cliente (401 sin token, 403 con otro rol); cada cliente ve
 * únicamente sus direcciones activas y la de otro responde 404.
 */
export const direccionesRoutes = Router();

direccionesRoutes.use(authenticate, authorize('Cliente'));
direccionesRoutes.get('/', c.listar);
direccionesRoutes.get('/:id', validate({ params: paramsId }), c.obtener);
direccionesRoutes.post('/', validate({ body: direccionBody }), c.crear);
direccionesRoutes.put('/:id', validate({ params: paramsId, body: direccionBody }), c.actualizar);
direccionesRoutes.delete('/:id', validate({ params: paramsId }), c.eliminar);
