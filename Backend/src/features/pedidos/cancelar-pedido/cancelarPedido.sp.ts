import sql from 'mssql';
import { detalle, pedido, solicitante } from '../compartido/pedido.sp.js';
import type { PuertosCancelarPedido } from './cancelarPedido.caso.js';

export const cancelarPedidoSp: PuertosCancelarPedido['pedidos'] = {
  cancelar: ({ idSolicitante, idPedido, motivo }) =>
    detalle('SP_Pedidos_Cancelar', [
      solicitante(idSolicitante),
      pedido(idPedido),
      { nombre: 'Motivo', tipo: sql.NVarChar(300), valor: motivo },
    ]),
};
