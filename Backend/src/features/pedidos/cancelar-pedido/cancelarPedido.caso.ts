import type { AvisosPedido } from '../compartido/avisosPedido.js';
import type { PedidoDetalle } from '../compartido/pedido.tipos.js';

export interface ComandoCancelarPedido {
  idSolicitante: number;
  idPedido: number;
  motivo: string | null;
}

export interface PuertosCancelarPedido {
  /** El SP devuelve la existencia por el kardex y libera el uso del cupón; 409 si ya despachó. */
  pedidos: { cancelar(comando: ComandoCancelarPedido): Promise<PedidoDetalle> };
  avisos: AvisosPedido;
}

/** El Cliente cancela los suyos antes del despacho; el personal, cualquiera. */
export function crearCancelarPedido({ pedidos, avisos }: PuertosCancelarPedido) {
  return async (comando: ComandoCancelarPedido): Promise<PedidoDetalle> =>
    avisos.cambio('CANCELADO', await pedidos.cancelar(comando));
}

export type CancelarPedido = ReturnType<typeof crearCancelarPedido>;
