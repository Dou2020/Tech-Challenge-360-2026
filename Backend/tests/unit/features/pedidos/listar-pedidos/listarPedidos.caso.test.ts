import { describe, expect, it, vi } from 'vitest';
import {
  crearListarPedidos,
  type PuertosListarPedidos,
} from '../../../../../src/features/pedidos/listar-pedidos/listarPedidos.caso.js';

describe('listarPedidos', () => {
  it('listar: pasa el rango de fechas y devuelve la forma paginada', async () => {
    // Arrange
    const pagina = { items: [], page: 1, pageSize: 20, total: 7 };
    const listar = vi.fn<PuertosListarPedidos['pedidos']['listar']>().mockResolvedValue(pagina);
    const listarPedidos = crearListarPedidos({ pedidos: { listar } });
    const paginacion = { page: 1, pageSize: 20, sort: 'total:desc' };

    // Act
    const r = await listarPedidos({
      idSolicitante: 6,
      filtros: { estado: 'PAGADO', desde: '2026-11-01' },
      paginacion,
    });

    // Assert
    expect(r).toBe(pagina);
    const [idSolicitante, criterios, enviada] = listar.mock.calls[0]!;
    expect(idSolicitante).toBe(6);
    expect(enviada).toBe(paginacion);
    expect(criterios).toMatchObject({ estado: 'PAGADO', idCliente: null, hasta: null, q: null });
    expect(criterios.desde?.toISOString()).toBe('2026-11-01T06:00:00.000Z');
  });
});
