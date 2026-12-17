import sql from 'mssql';
import type { Paginacion, RespuestaPaginada } from '../../nucleo/paginacion.js';
import type { ParametroSp, ResultadoSp } from './executeSp.js';

/** Parámetros @Pagina, @TamanoPagina y @Orden que reciben todos los SPs de listado. */
export function parametrosPaginacion({ page, pageSize, sort }: Paginacion): ParametroSp[] {
  return [
    { nombre: 'Pagina', tipo: sql.Int, valor: page },
    { nombre: 'TamanoPagina', tipo: sql.Int, valor: pageSize },
    { nombre: 'Orden', tipo: sql.NVarChar(50), valor: sort },
  ];
}

/**
 * Arma `{ items, page, pageSize, total }` con el resultado de un SP de listado:
 * el primer result set son las filas y el segundo trae una fila con `Total`.
 */
export function respuestaPaginada<F, T = F>(
  resultado: ResultadoSp<F>,
  { page, pageSize }: Paginacion,
  mapear: (fila: F) => T = (fila) => fila as unknown as T,
): RespuestaPaginada<T> {
  const filaTotal = resultado.resultSets[1]?.[0] as { Total?: number } | undefined;
  return {
    items: resultado.filas.map(mapear),
    page,
    pageSize,
    total: filaTotal?.Total ?? 0,
  };
}
