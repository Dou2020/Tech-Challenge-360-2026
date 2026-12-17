import type { Router } from 'express';
import { idSolicitante } from '../../../http/peticion.js';
import type { ListarEstados } from './listarEstados.caso.js';

/** GET /api/pedidos/estados (cualquier usuario autenticado). */
export function registrarListarEstados(router: Router, listarEstados: ListarEstados): void {
  router.get('/estados', async (req, res) => {
    res.json(await listarEstados(idSolicitante(req)));
  });
}
