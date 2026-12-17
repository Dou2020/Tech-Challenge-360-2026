import type { Cache } from '../../../nucleo/puertos/cache.js';
import type { PublicadorEventos } from '../../../nucleo/puertos/eventos.js';
import type { Registro } from '../../../nucleo/puertos/registro.js';
import type { Reloj } from '../../../nucleo/puertos/reloj.js';
import type {
  DevolucionRegistrada,
  LineaDevolucion,
  PedidoDetalle,
} from '../compartido/pedido.tipos.js';

export interface ComandoRegistrarDevolucion {
  idSolicitante: number;
  idPedido: number;
  motivo: string;
  lineas: LineaDevolucion[];
}

export interface PuertosRegistrarDevolucion {
  /** 409 si el pedido no está entregado; 422 si una cantidad excede lo vendido menos lo devuelto. */
  devoluciones: { registrar(comando: ComandoRegistrarDevolucion): Promise<DevolucionRegistrada> };
  /** Para leer el dueño del pedido, que el evento necesita y el SP no devuelve. */
  pedidos: { obtener(idSolicitante: number, idPedido: number): Promise<PedidoDetalle> };
  cache: Pick<Cache, 'invalidar'>;
  eventos: PublicadorEventos;
  registro: Pick<Registro, 'error'>;
  reloj: Reloj;
}

/** Devolución por líneas (Operador y Administrador), solo de pedidos entregados. */
export function crearRegistrarDevolucion({
  devoluciones,
  pedidos,
  cache,
  eventos,
  registro,
  reloj,
}: PuertosRegistrarDevolucion) {
  return async (comando: ComandoRegistrarDevolucion): Promise<DevolucionRegistrada> => {
    const devolucion = await devoluciones.registrar(comando);
    await cache.invalidar('reportes');
    // El dueño se lee después del commit. Si esa lectura falla, la devolución ya quedó registrada
    // y solo se omite el aviso.
    try {
      const { idUsuario } = await pedidos.obtener(comando.idSolicitante, devolucion.idPedido);
      await eventos.publicar({
        tipo: 'DEVOLUCION',
        idPedido: devolucion.idPedido,
        idUsuario,
        estado: devolucion.estadoPedido,
        fecha: reloj.ahora().toISOString(),
      });
    } catch (error) {
      registro.error(
        { err: error, idPedido: devolucion.idPedido },
        'No se pudo avisar la devolución',
      );
    }
    return devolucion;
  };
}

export type RegistrarDevolucion = ReturnType<typeof crearRegistrarDevolucion>;
