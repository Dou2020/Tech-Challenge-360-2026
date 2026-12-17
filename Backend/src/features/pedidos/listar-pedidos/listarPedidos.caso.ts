import { rangoFechas } from '../../../nucleo/fechas.js';
import type { Paginacion, RespuestaPaginada } from '../../../nucleo/paginacion.js';
import type { PedidoResumen } from '../compartido/pedido.tipos.js';

/** Filtros tal como llegan de la query (`desde`/`hasta`: día de Guatemala o instante ISO). */
export interface FiltrosPedidos {
  estado?: string | undefined;
  idCliente?: number | undefined;
  desde?: string | undefined;
  hasta?: string | undefined;
  q?: string | undefined;
}

/** Filtros listos para el SP: instantes UTC y null en lugar de ausente. */
export interface CriteriosPedidos {
  estado: string | null;
  idCliente: number | null;
  desde: Date | null;
  hasta: Date | null;
  q: string | null;
}

export interface ComandoListarPedidos {
  idSolicitante: number;
  filtros: FiltrosPedidos;
  paginacion: Paginacion;
}

export interface PuertosListarPedidos {
  pedidos: {
    listar(
      idSolicitante: number,
      criterios: CriteriosPedidos,
      paginacion: Paginacion,
    ): Promise<RespuestaPaginada<PedidoResumen>>;
  };
}

/** Un Cliente solo ve los suyos: el SP ignora `idCliente` para ese rol. */
export function crearListarPedidos({ pedidos }: PuertosListarPedidos) {
  return ({
    idSolicitante,
    filtros,
    paginacion,
  }: ComandoListarPedidos): Promise<RespuestaPaginada<PedidoResumen>> =>
    pedidos.listar(
      idSolicitante,
      {
        estado: filtros.estado ?? null,
        idCliente: filtros.idCliente ?? null,
        ...rangoFechas(filtros.desde, filtros.hasta),
        q: filtros.q ?? null,
      },
      paginacion,
    );
}

export type ListarPedidos = ReturnType<typeof crearListarPedidos>;
