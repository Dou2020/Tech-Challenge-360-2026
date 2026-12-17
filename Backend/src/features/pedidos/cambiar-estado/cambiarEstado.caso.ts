import type { AvisosPedido } from '../compartido/avisosPedido.js';
import type { PedidoDetalle } from '../compartido/pedido.tipos.js';

export interface ComandoCambiarEstado {
  idSolicitante: number;
  idPedido: number;
  /** Código del estado destino (EN_PREPARACION, DESPACHADO, ENTREGADO). */
  estado: string;
  comentario: string | null;
}

export interface PuertosCambiarEstado {
  /**
   * 409 si el rol no puede esa transición, el estado no cambia o el destino es CANCELADO o
   * DEVUELTO* (tienen su propio endpoint). La tabla TransicionEstadoPedido decide.
   */
  pedidos: { cambiarEstado(comando: ComandoCambiarEstado): Promise<PedidoDetalle> };
  avisos: AvisosPedido;
}

export function crearCambiarEstado({ pedidos, avisos }: PuertosCambiarEstado) {
  return async (comando: ComandoCambiarEstado): Promise<PedidoDetalle> =>
    avisos.cambio('ESTADO', await pedidos.cambiarEstado(comando));
}

export type CambiarEstado = ReturnType<typeof crearCambiarEstado>;
