import type { PedidoDetalle } from '../compartido/pedido.tipos.js';

export interface PuertosObtenerPedido {
  pedidos: { obtener(idSolicitante: number, idPedido: number): Promise<PedidoDetalle> };
}

/** Detalle con líneas congeladas y las transiciones que el solicitante puede hacer. */
export function crearObtenerPedido({ pedidos }: PuertosObtenerPedido) {
  return ({ idSolicitante, idPedido }: { idSolicitante: number; idPedido: number }) =>
    pedidos.obtener(idSolicitante, idPedido);
}

export type ObtenerPedido = ReturnType<typeof crearObtenerPedido>;
