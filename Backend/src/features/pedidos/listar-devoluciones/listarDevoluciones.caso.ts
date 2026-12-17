import type { Devolucion } from '../compartido/pedido.tipos.js';

export interface PuertosListarDevoluciones {
  pedidos: { listarDevoluciones(idSolicitante: number, idPedido: number): Promise<Devolucion[]> };
}

/** Devoluciones del pedido, cada una con sus líneas. */
export function crearListarDevoluciones({ pedidos }: PuertosListarDevoluciones) {
  return ({ idSolicitante, idPedido }: { idSolicitante: number; idPedido: number }) =>
    pedidos.listarDevoluciones(idSolicitante, idPedido);
}

export type ListarDevoluciones = ReturnType<typeof crearListarDevoluciones>;
