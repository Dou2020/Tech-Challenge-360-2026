import sql from 'mssql';
import { executeSp } from '../../../infraestructura/sqlserver/executeSp.js';
import {
  parametrosPaginacion,
  respuestaPaginada,
} from '../../../infraestructura/sqlserver/paginacionSp.js';
import { aIso } from '../../../nucleo/fechas.js';
import { aMonto } from '../../../nucleo/montos.js';
import { solicitante } from '../compartido/pedido.sp.js';
import type { PedidoResumen } from '../compartido/pedido.tipos.js';
import type { PuertosListarPedidos } from './listarPedidos.caso.js';

/** Fila de SP_Pedidos_Listar (RS1). */
interface FilaPedidoListado {
  IDPedido: number;
  NumeroPedido: string;
  IDUsuario: number;
  Cliente: string;
  CorreoCliente: string;
  Estado: string;
  NombreEstado: string;
  Subtotal: number;
  Descuento: number;
  CostoEnvio: number;
  Total: number;
  CantidadLineas: number;
  CantidadUnidades: number;
  FechaCreacion: Date;
}

function aResumen(f: FilaPedidoListado): PedidoResumen {
  return {
    idPedido: f.IDPedido,
    numeroPedido: f.NumeroPedido,
    idUsuario: f.IDUsuario,
    cliente: f.Cliente,
    correoCliente: f.CorreoCliente,
    estado: f.Estado,
    nombreEstado: f.NombreEstado,
    subtotal: aMonto(f.Subtotal),
    descuento: aMonto(f.Descuento),
    costoEnvio: aMonto(f.CostoEnvio),
    total: aMonto(f.Total),
    cantidadLineas: f.CantidadLineas,
    cantidadUnidades: f.CantidadUnidades,
    fechaCreacion: aIso(f.FechaCreacion),
  };
}

export const listarPedidosSp: PuertosListarPedidos['pedidos'] = {
  async listar(idSolicitante, criterios, paginacion) {
    const resultado = await executeSp<FilaPedidoListado>('SP_Pedidos_Listar', [
      solicitante(idSolicitante),
      { nombre: 'Estado', tipo: sql.NVarChar(30), valor: criterios.estado },
      { nombre: 'IDCliente', tipo: sql.Int, valor: criterios.idCliente },
      { nombre: 'Desde', tipo: sql.DateTime2(3), valor: criterios.desde },
      { nombre: 'Hasta', tipo: sql.DateTime2(3), valor: criterios.hasta },
      { nombre: 'Texto', tipo: sql.NVarChar(50), valor: criterios.q },
      ...parametrosPaginacion(paginacion),
    ]);
    return respuestaPaginada(resultado, paginacion, aResumen);
  },
};
