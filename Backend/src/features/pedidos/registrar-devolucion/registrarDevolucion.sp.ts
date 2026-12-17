import sql from 'mssql';
import { executeSp } from '../../../infraestructura/sqlserver/executeSp.js';
import { aIso } from '../../../nucleo/fechas.js';
import { aMonto } from '../../../nucleo/montos.js';
import { pedido, solicitante } from '../compartido/pedido.sp.js';
import type { PuertosRegistrarDevolucion } from './registrarDevolucion.caso.js';

interface FilaDevolucionRegistrada {
  IDDevolucion: number;
  IDPedido: number;
  Tipo: string;
  MontoReembolso: number;
  Motivo: string;
  EstadoPedido: string;
  Fecha: Date;
}

/** `lineas` viaja como JSON en @Lineas. */
export const registrarDevolucionSp: PuertosRegistrarDevolucion['devoluciones'] = {
  async registrar({ idSolicitante, idPedido, motivo, lineas }) {
    const { filas } = await executeSp<FilaDevolucionRegistrada>('SP_Pedidos_RegistrarDevolucion', [
      solicitante(idSolicitante),
      pedido(idPedido),
      { nombre: 'Motivo', tipo: sql.NVarChar(300), valor: motivo },
      { nombre: 'Lineas', tipo: sql.NVarChar(sql.MAX), valor: JSON.stringify(lineas) },
    ]);
    const f = filas[0];
    if (!f) throw new Error('SP_Pedidos_RegistrarDevolucion no devolvió la devolución');
    return {
      idDevolucion: f.IDDevolucion,
      idPedido: f.IDPedido,
      tipo: f.Tipo,
      montoReembolso: aMonto(f.MontoReembolso),
      motivo: f.Motivo,
      estadoPedido: f.EstadoPedido,
      fecha: aIso(f.Fecha),
    };
  },
};
