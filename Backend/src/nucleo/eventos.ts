/** Qué ocurrió con el pedido; coincide con los puntos que invalidan la caché de reportes. */
export type TipoEventoPedido = 'CREADO' | 'CANCELADO' | 'ESTADO' | 'DEVOLUCION';

/**
 * Aviso de que un pedido cambió. No lleva montos: quien lo recibe vuelve a pedir los datos
 * (reportes, listas y detalle de pedidos).
 */
export interface EventoPedido {
  tipo: TipoEventoPedido;
  idPedido: number;
  /** Dueño del pedido (no quien hizo el cambio): el stream de pedidos filtra por él al Cliente. */
  idUsuario: number;
  estado: string;
  /** ISO 8601 UTC. */
  fecha: string;
}

export type OyenteEvento = (evento: EventoPedido) => void;

/** Decide si un evento se reenvía a una conexión (p. ej. solo los pedidos del Cliente). */
export type FiltroEvento = (evento: EventoPedido) => boolean;
