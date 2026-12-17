import { executeSp } from '../../../infraestructura/sqlserver/executeSp.js';
import { solicitante } from '../compartido/pedido.sp.js';
import type { PuertosListarEstados } from './listarEstados.caso.js';

interface FilaEstadoPedido {
  IDEstadoPedido: number;
  Codigo: string;
  Nombre: string;
  EsFinal: boolean;
}

interface FilaTransicionCatalogo {
  CodigoOrigen: string;
  CodigoDestino: string;
  Rol: string;
  PermitidaParaSolicitante: boolean;
  Via: 'ESTADO' | 'CANCELAR' | 'DEVOLUCION';
}

export const listarEstadosSp: PuertosListarEstados['pedidos'] = {
  async listarEstados(idSolicitante) {
    const { resultSets } = await executeSp('SP_Pedidos_ListarTransiciones', [
      solicitante(idSolicitante),
    ]);
    const estados = (resultSets[0] ?? []) as FilaEstadoPedido[];
    const transiciones = (resultSets[1] ?? []) as FilaTransicionCatalogo[];
    return {
      estados: estados.map((e) => ({
        codigo: e.Codigo,
        nombre: e.Nombre,
        esFinal: Boolean(e.EsFinal),
      })),
      transiciones: transiciones.map((t) => ({
        origen: t.CodigoOrigen,
        destino: t.CodigoDestino,
        rol: t.Rol,
        permitida: Boolean(t.PermitidaParaSolicitante),
        via: t.Via,
      })),
    };
  },
};
