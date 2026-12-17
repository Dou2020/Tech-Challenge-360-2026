import { describe, expect, it, vi } from 'vitest';
import { listarPedidosSp } from '../../../../../src/features/pedidos/listar-pedidos/listarPedidos.sp.js';
import { executeSp } from '../../../../../src/infraestructura/sqlserver/executeSp.js';
import { FECHA } from '../pedido.fixture.js';

vi.mock('../../../../../src/infraestructura/sqlserver/executeSp.js', () => ({
  executeSp: vi.fn(),
}));

describe('listarPedidosSp', () => {
  it('convierte las filas al resumen con montos string y lee el total del segundo result set', async () => {
    // Arrange
    vi.mocked(executeSp).mockResolvedValue({
      filas: [
        {
          IDPedido: 1,
          NumeroPedido: 'SC-1',
          IDUsuario: 6,
          Cliente: 'Ana',
          CorreoCliente: 'a@x.gt',
          Estado: 'PAGADO',
          NombreEstado: 'Pagado',
          Subtotal: 10,
          Descuento: 0,
          CostoEnvio: 5,
          Total: 15,
          CantidadLineas: 1,
          CantidadUnidades: 1,
          FechaCreacion: FECHA,
        },
      ],
      resultSets: [[], [{ Total: 7 }]],
      returnValue: 0,
    });
    const desde = new Date('2026-11-01T06:00:00.000Z');

    // Act
    const r = await listarPedidosSp.listar(
      6,
      { estado: 'PAGADO', idCliente: null, desde, hasta: null, q: null },
      { page: 1, pageSize: 20, sort: 'total:desc' },
    );

    // Assert
    expect(r).toMatchObject({ page: 1, pageSize: 20, total: 7 });
    expect(r.items[0]).toMatchObject({ idPedido: 1, total: '15.00', estado: 'PAGADO' });
    const [nombre, parametros] = vi.mocked(executeSp).mock.calls[0]!;
    expect(nombre).toBe('SP_Pedidos_Listar');
    expect(parametros).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ nombre: 'IDUsuarioSolicitante', valor: 6 }),
        expect.objectContaining({ nombre: 'Estado', valor: 'PAGADO' }),
        expect.objectContaining({ nombre: 'Desde', valor: desde }),
        expect.objectContaining({ nombre: 'Hasta', valor: null }),
      ]),
    );
  });
});
