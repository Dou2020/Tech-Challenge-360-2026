import sql from 'mssql';
import {
  executeSp,
  type NombreSp,
  type ParametroSp,
} from '../../../infraestructura/sqlserver/executeSp.js';
import { aIso } from '../../../nucleo/fechas.js';
import { aMonto } from '../../../nucleo/montos.js';
import type { PedidoDetalle } from './pedido.tipos.js';

/*
 * Adaptador compartido de los slices de pedidos: parámetros comunes y el detalle del pedido
 * (3 result sets), que devuelven ObtenerPorId, CambiarEstado y Cancelar.
 *
 * @IDUsuarioSolicitante sale siempre del JWT; el SP busca el rol en la base. Para un Cliente, un
 * pedido ajeno es 50004 (404). Los SPs de escritura validan además al solicitante (50004/50012).
 */

export const solicitante = (idUsuario: number): ParametroSp => ({
  nombre: 'IDUsuarioSolicitante',
  tipo: sql.Int,
  valor: idUsuario,
});

export const pedido = (idPedido: number): ParametroSp => ({
  nombre: 'IDPedido',
  tipo: sql.Int,
  valor: idPedido,
});

/** RS1 de SP_Pedidos_ObtenerPorId, CambiarEstado y Cancelar. */
export interface FilaPedido {
  IDPedido: number;
  NumeroPedido: string;
  IDUsuario: number;
  Cliente: string;
  CorreoCliente: string;
  Estado: string;
  NombreEstado: string;
  EsFinal: boolean;
  /** NULL en un retiro en sucursal. */
  IDDireccion: number | null;
  DireccionEntrega: string;
  /** Solo en el detalle (SP_Pedidos_ObtenerPorId). IDSucursal y Sucursal son NULL con envío a domicilio. */
  IDSucursal?: number | null;
  Sucursal?: string | null;
  RetiroEnSucursal?: boolean;
  IDMetodoEnvio: number;
  MetodoEnvio: string;
  DiasEstimados: number;
  IDCupon: number | null;
  CodigoCupon: string | null;
  Subtotal: number;
  Descuento: number;
  CostoEnvio: number;
  MontoIVA: number;
  Total: number;
  MontoReembolsado: number;
  IDPago: number;
  MetodoPago: string;
  MontoPago: number;
  EstadoPago: string;
  ReferenciaTransaccion: string;
  FechaPago: Date;
  FechaCreacion: Date;
}

/** RS2: líneas con precios congelados. */
export interface FilaLineaPedido {
  IDPedidoDetalle: number;
  IDVariante: number;
  SKU: string;
  NombreProducto: string;
  DescripcionVariante: string | null;
  Cantidad: number;
  PrecioUnitario: number;
  DescuentoLinea: number;
  Subtotal: number;
  CantidadDevuelta: number;
  CantidadDevolvible: number;
}

/** RS3: transiciones posibles para el rol del solicitante. */
export interface FilaTransicionPosible {
  CodigoEstado: string;
  NombreEstado: string;
  Via: 'ESTADO' | 'CANCELAR' | 'DEVOLUCION';
}

export interface ResultadoDetallePedidoSp {
  pedido: FilaPedido;
  lineas: FilaLineaPedido[];
  transiciones: FilaTransicionPosible[];
}

/** Ensambla los 3 result sets: pedido, líneas congeladas y transiciones posibles. */
export function armarDetalle({
  pedido: p,
  lineas,
  transiciones,
}: ResultadoDetallePedidoSp): PedidoDetalle {
  return {
    idPedido: p.IDPedido,
    numeroPedido: p.NumeroPedido,
    idUsuario: p.IDUsuario,
    cliente: p.Cliente,
    correoCliente: p.CorreoCliente,
    estado: p.Estado,
    nombreEstado: p.NombreEstado,
    esFinal: Boolean(p.EsFinal),
    direccion: { idDireccion: p.IDDireccion, entrega: p.DireccionEntrega },
    retiroEnSucursal: Boolean(p.RetiroEnSucursal),
    sucursal:
      p.IDSucursal === null || p.IDSucursal === undefined
        ? null
        : { idSucursal: p.IDSucursal, nombre: p.Sucursal ?? '' },
    metodoEnvio: {
      idMetodoEnvio: p.IDMetodoEnvio,
      nombre: p.MetodoEnvio,
      diasEstimados: p.DiasEstimados,
    },
    cupon: p.IDCupon === null ? null : { idCupon: p.IDCupon, codigo: p.CodigoCupon ?? '' },
    subtotal: aMonto(p.Subtotal),
    descuento: aMonto(p.Descuento),
    costoEnvio: aMonto(p.CostoEnvio),
    montoIVA: aMonto(p.MontoIVA),
    total: aMonto(p.Total),
    montoReembolsado: aMonto(p.MontoReembolsado),
    pago: {
      idPago: p.IDPago,
      metodoPago: p.MetodoPago,
      monto: aMonto(p.MontoPago),
      estado: p.EstadoPago,
      referencia: p.ReferenciaTransaccion,
      fecha: aIso(p.FechaPago),
    },
    fechaCreacion: aIso(p.FechaCreacion),
    lineas: lineas.map((l) => ({
      idPedidoDetalle: l.IDPedidoDetalle,
      idVariante: l.IDVariante,
      sku: l.SKU,
      nombreProducto: l.NombreProducto,
      variante: l.DescripcionVariante,
      cantidad: l.Cantidad,
      precioUnitario: aMonto(l.PrecioUnitario),
      descuentoLinea: aMonto(l.DescuentoLinea),
      subtotal: aMonto(l.Subtotal),
      cantidadDevuelta: l.CantidadDevuelta,
      cantidadDevolvible: l.CantidadDevolvible,
    })),
    transiciones: transiciones.map((t) => ({
      estado: t.CodigoEstado,
      nombre: t.NombreEstado,
      via: t.Via,
    })),
  };
}

/** Ejecuta un SP que devuelve el detalle del pedido y lo convierte al DTO. */
export async function detalle(nombre: NombreSp, parametros: ParametroSp[]): Promise<PedidoDetalle> {
  const { resultSets } = await executeSp(nombre, parametros);
  const fila = resultSets[0]?.[0] as FilaPedido | undefined;
  if (!fila) throw new Error(`${nombre} no devolvió el pedido`);
  return armarDetalle({
    pedido: fila,
    lineas: (resultSets[1] ?? []) as FilaLineaPedido[],
    transiciones: (resultSets[2] ?? []) as FilaTransicionPosible[],
  });
}

/** Lectura del detalle (SP_Pedidos_ObtenerPorId); la usan obtener-pedido y registrar-devolucion. */
export const detallePedidoSp = {
  obtener: (idSolicitante: number, idPedido: number): Promise<PedidoDetalle> =>
    detalle('SP_Pedidos_ObtenerPorId', [solicitante(idSolicitante), pedido(idPedido)]),
};
