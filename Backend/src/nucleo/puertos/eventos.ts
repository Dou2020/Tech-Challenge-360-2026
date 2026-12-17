import type { EventoPedido, OyenteEvento } from '../eventos.js';

/** Avisa a las vistas abiertas que un pedido cambió. Fail-open: un fallo solo se registra. */
export interface PublicadorEventos {
  publicar(evento: EventoPedido): Promise<void>;
}

/** Recibe los avisos de pedidos. Si no puede suscribirse, lanza 503 SERVICIO_NO_DISPONIBLE. */
export interface SuscriptorEventos {
  /** Registra el oyente y devuelve la función que lo cancela. */
  suscribir(oyente: OyenteEvento): Promise<() => void>;
}
