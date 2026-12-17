import type { EstadosPedido } from '../compartido/pedido.tipos.js';

export interface PuertosListarEstados {
  pedidos: { listarEstados(idSolicitante: number): Promise<EstadosPedido> };
}

/** Catálogo de estados y transiciones, con la marca de las que puede hacer el solicitante. */
export function crearListarEstados({ pedidos }: PuertosListarEstados) {
  return (idSolicitante: number): Promise<EstadosPedido> => pedidos.listarEstados(idSolicitante);
}

export type ListarEstados = ReturnType<typeof crearListarEstados>;
