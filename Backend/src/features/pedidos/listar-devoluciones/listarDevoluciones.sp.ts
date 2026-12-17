import { executeSp } from '../../../infraestructura/sqlserver/executeSp.js';
import { aIso } from '../../../nucleo/fechas.js';
import { aMonto } from '../../../nucleo/montos.js';
import { pedido, solicitante } from '../compartido/pedido.sp.js';
import type { PuertosListarDevoluciones } from './listarDevoluciones.caso.js';

interface FilaDevolucion {
  IDDevolucion: number;
  IDPedido: number;
  Tipo: string;
  Motivo: string;
  MontoReembolso: number;
  IDUsuario: number;
  Usuario: string;
  Fecha: Date;
}

interface FilaDevolucionDetalle {
  IDDevolucion: number;
  IDDevolucionDetalle: number;
  IDPedidoDetalle: number;
  SKU: string;
  NombreProducto: string;
  DescripcionVariante: string | null;
  Cantidad: number;
  MontoReembolso: number;
}

/** RS1: devoluciones; RS2: sus líneas, que se agrupan por IDDevolucion. */
export const listarDevolucionesSp: PuertosListarDevoluciones['pedidos'] = {
  async listarDevoluciones(idSolicitante, idPedido) {
    const { resultSets } = await executeSp('SP_Pedidos_ListarDevoluciones', [
      solicitante(idSolicitante),
      pedido(idPedido),
    ]);
    const devoluciones = (resultSets[0] ?? []) as FilaDevolucion[];
    const lineas = (resultSets[1] ?? []) as FilaDevolucionDetalle[];
    return devoluciones.map((d) => ({
      idDevolucion: d.IDDevolucion,
      idPedido: d.IDPedido,
      tipo: d.Tipo,
      motivo: d.Motivo,
      montoReembolso: aMonto(d.MontoReembolso),
      idUsuario: d.IDUsuario,
      usuario: d.Usuario,
      fecha: aIso(d.Fecha),
      lineas: lineas
        .filter((l) => l.IDDevolucion === d.IDDevolucion)
        .map((l) => ({
          idDevolucionDetalle: l.IDDevolucionDetalle,
          idPedidoDetalle: l.IDPedidoDetalle,
          sku: l.SKU,
          nombreProducto: l.NombreProducto,
          variante: l.DescripcionVariante,
          cantidad: l.Cantidad,
          montoReembolso: aMonto(l.MontoReembolso),
        })),
    }));
  },
};
