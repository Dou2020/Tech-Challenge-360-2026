import { describe, expect, it } from 'vitest';
import { listarPedidosQuery } from '../../../../../src/features/pedidos/listar-pedidos/listarPedidos.schema.js';

describe('listarPedidosQuery', () => {
  it('listarPedidosQuery rechaza desde > hasta y un sort fuera de la lista', () => {
    // Act
    const rango = listarPedidosQuery.safeParse({ desde: '2026-11-02', hasta: '2026-11-01' });
    const orden = listarPedidosQuery.safeParse({ sort: 'cliente:asc' });

    // Assert
    expect(rango.success).toBe(false);
    expect(orden.success).toBe(false);
  });
});
