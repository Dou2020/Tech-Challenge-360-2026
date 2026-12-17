import type { CambioEstado } from '../compartido/pedido.tipos.js';

export interface PuertosHistorialPedido {
  pedidos: { historial(idSolicitante: number, idPedido: number): Promise<CambioEstado[]> };
}

/** Historial de estados del pedido, del más antiguo al más reciente. */
export function crearHistorialPedido({ pedidos }: PuertosHistorialPedido) {
  return ({ idSolicitante, idPedido }: { idSolicitante: number; idPedido: number }) =>
    pedidos.historial(idSolicitante, idPedido);
}

export type HistorialPedido = ReturnType<typeof crearHistorialPedido>;
