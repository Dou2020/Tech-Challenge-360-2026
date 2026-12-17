import { describe, expect, it, vi } from 'vitest';
import { listarDevolucionesSp } from '../../../../../src/features/pedidos/listar-devoluciones/listarDevoluciones.sp.js';
import { executeSp } from '../../../../../src/infraestructura/sqlserver/executeSp.js';
import { FECHA } from '../pedido.fixture.js';

vi.mock('../../../../../src/infraestructura/sqlserver/executeSp.js', () => ({
  executeSp: vi.fn(),
}));

describe('listarDevolucionesSp', () => {
  it('listarDevoluciones agrupa las líneas por devolución', async () => {
    // Arrange
    vi.mocked(executeSp).mockResolvedValue({
      filas: [],
      resultSets: [
        [
          {
            IDDevolucion: 1,
            IDPedido: 3,
            Tipo: 'PARCIAL',
            Motivo: 'm',
            MontoReembolso: 10,
            IDUsuario: 2,
            Usuario: 'Op',
            Fecha: FECHA,
          },
          {
            IDDevolucion: 2,
            IDPedido: 3,
            Tipo: 'TOTAL',
            Motivo: 'n',
            MontoReembolso: 5,
            IDUsuario: 2,
            Usuario: 'Op',
            Fecha: FECHA,
          },
        ],
        [
          {
            IDDevolucion: 2,
            IDDevolucionDetalle: 9,
            IDPedidoDetalle: 10,
            SKU: 'S1',
            NombreProducto: 'C',
            DescripcionVariante: null,
            Cantidad: 1,
            MontoReembolso: 5,
          },
        ],
      ],
      returnValue: 0,
    });

    // Act
    const r = await listarDevolucionesSp.listarDevoluciones(2, 3);

    // Assert
    expect(vi.mocked(executeSp).mock.calls[0]![0]).toBe('SP_Pedidos_ListarDevoluciones');
    expect(r[0]!.lineas).toHaveLength(0);
    expect(r[1]!.lineas).toEqual([
      expect.objectContaining({ idPedidoDetalle: 10, montoReembolso: '5.00' }),
    ]);
  });
});
