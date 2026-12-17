import sql from 'mssql';
import { detalle, pedido, solicitante } from '../compartido/pedido.sp.js';
import type { PuertosCambiarEstado } from './cambiarEstado.caso.js';

export const cambiarEstadoSp: PuertosCambiarEstado['pedidos'] = {
  cambiarEstado: ({ idSolicitante, idPedido, estado, comentario }) =>
    detalle('SP_Pedidos_CambiarEstado', [
      solicitante(idSolicitante),
      pedido(idPedido),
      { nombre: 'CodigoEstado', tipo: sql.NVarChar(30), valor: estado },
      { nombre: 'Comentario', tipo: sql.NVarChar(300), valor: comentario },
    ]),
};
