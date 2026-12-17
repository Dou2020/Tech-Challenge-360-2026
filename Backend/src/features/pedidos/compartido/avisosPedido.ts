import type { TipoEventoPedido } from '../../../nucleo/eventos.js';
import type { Cache } from '../../../nucleo/puertos/cache.js';
import type { PublicadorEventos } from '../../../nucleo/puertos/eventos.js';
import type { Reloj } from '../../../nucleo/puertos/reloj.js';

/** Lo mínimo del pedido que lleva el aviso. */
export interface PedidoAvisado {
  idPedido: number;
  /** Dueño del pedido: el stream filtra por él al Cliente. */
  idUsuario: number;
  estado: string;
}

export interface AvisosPedido {
  /**
   * Avisa que el pedido cambió: invalida los reportes y después publica el evento, en ese orden,
   * para que la petición que dispare el aviso lea datos frescos (MISS). Devuelve el mismo pedido.
   * Llamar después de que el SP confirmó.
   */
  cambio<T extends PedidoAvisado>(tipo: TipoEventoPedido, pedido: T): Promise<T>;
}

export interface PuertosAvisosPedido {
  cache: Pick<Cache, 'invalidar'>;
  eventos: PublicadorEventos;
  reloj: Reloj;
}

/** Cancelar, cambiar el estado y devolver cambian lo que cuentan los reportes. */
export function crearAvisosPedido({ cache, eventos, reloj }: PuertosAvisosPedido): AvisosPedido {
  return {
    async cambio(tipo, pedido) {
      await cache.invalidar('reportes');
      await eventos.publicar({
        tipo,
        idPedido: pedido.idPedido,
        idUsuario: pedido.idUsuario,
        estado: pedido.estado,
        fecha: reloj.ahora().toISOString(),
      });
      return pedido;
    },
  };
}
