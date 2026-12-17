import { executeSp } from '../../../infraestructura/sqlserver/executeSp.js';
import { aIso } from '../../../nucleo/fechas.js';
import { pedido, solicitante } from '../compartido/pedido.sp.js';
import type { PuertosHistorialPedido } from './historialPedido.caso.js';

interface FilaHistorialEstado {
  IDHistorialEstadoPedido: number;
  IDPedido: number;
  CodigoEstadoAnterior: string | null;
  EstadoAnterior: string | null;
  CodigoEstadoNuevo: string;
  EstadoNuevo: string;
  IDUsuario: number;
  Usuario: string;
  Comentario: string | null;
  Fecha: Date;
}

export const historialPedidoSp: PuertosHistorialPedido['pedidos'] = {
  async historial(idSolicitante, idPedido) {
    const { filas } = await executeSp<FilaHistorialEstado>('SP_Pedidos_ObtenerHistorialEstados', [
      solicitante(idSolicitante),
      pedido(idPedido),
    ]);
    return filas.map((f) => ({
      idHistorialEstadoPedido: f.IDHistorialEstadoPedido,
      idPedido: f.IDPedido,
      estadoAnterior:
        f.CodigoEstadoAnterior === null
          ? null
          : { codigo: f.CodigoEstadoAnterior, nombre: f.EstadoAnterior ?? '' },
      estadoNuevo: { codigo: f.CodigoEstadoNuevo, nombre: f.EstadoNuevo },
      idUsuario: f.IDUsuario,
      usuario: f.Usuario,
      comentario: f.Comentario,
      fecha: aIso(f.Fecha),
    }));
  },
};
