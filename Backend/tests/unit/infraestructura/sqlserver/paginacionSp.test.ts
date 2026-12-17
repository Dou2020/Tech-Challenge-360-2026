import { describe, expect, it } from 'vitest';
import type { ResultadoSp } from '../../../../src/infraestructura/sqlserver/executeSp.js';
import {
  parametrosPaginacion,
  respuestaPaginada,
} from '../../../../src/infraestructura/sqlserver/paginacionSp.js';

describe('parametrosPaginacion y respuestaPaginada', () => {
  const paginacion = { page: 2, pageSize: 10, sort: 'nombre:asc' };

  it('arma los parámetros @Pagina, @TamanoPagina y @Orden', () => {
    expect(
      parametrosPaginacion(paginacion).map(({ nombre, valor }) => ({ nombre, valor })),
    ).toEqual([
      { nombre: 'Pagina', valor: 2 },
      { nombre: 'TamanoPagina', valor: 10 },
      { nombre: 'Orden', valor: 'nombre:asc' },
    ]);
  });

  it('lee las filas del primer result set y el total del segundo', () => {
    const filas = [{ Nombre: 'Camisa' }, { Nombre: 'Pantalón' }];
    const resultado: ResultadoSp<{ Nombre: string }> = {
      filas,
      resultSets: [filas, [{ Total: 12 }]],
      returnValue: 0,
    };

    expect(respuestaPaginada(resultado, paginacion, (fila) => fila.Nombre)).toEqual({
      items: ['Camisa', 'Pantalón'],
      page: 2,
      pageSize: 10,
      total: 12,
    });
  });

  it('devuelve total 0 si el SP no trae el segundo result set', () => {
    const resultado: ResultadoSp<unknown> = { filas: [], resultSets: [[]], returnValue: 0 };

    expect(respuestaPaginada(resultado, paginacion).total).toBe(0);
  });
});
