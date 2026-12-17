import { describe, expect, it, vi } from 'vitest';
import { registrarDevolucionSp } from '../../../../../src/features/pedidos/registrar-devolucion/registrarDevolucion.sp.js';
import { executeSp } from '../../../../../src/infraestructura/sqlserver/executeSp.js';
import { FECHA } from '../pedido.fixture.js';

vi.mock('../../../../../src/infraestructura/sqlserver/executeSp.js', () => ({
  executeSp: vi.fn(),
}));

describe('registrarDevolucionSp', () => {
  it('registrarDevolucion envía las líneas como JSON y da forma camelCase', async () => {
    // Arrange
    vi.mocked(executeSp).mockResolvedValue({
      filas: [
        {
          IDDevolucion: 77,
          IDPedido: 3,
          Tipo: 'PARCIAL',
          MontoReembolso: 134.1,
          Motivo: 'Talla',
          EstadoPedido: 'DEVUELTO_PARCIAL',
          Fecha: FECHA,
        },
      ],
      resultSets: [],
      returnValue: 0,
    });

    // Act
    const r = await registrarDevolucionSp.registrar({
      idSolicitante: 2,
      idPedido: 3,
      motivo: 'Talla',
      lineas: [{ idPedidoDetalle: 10, cantidad: 1 }],
    });

    // Assert
    expect(r).toEqual({
      idDevolucion: 77,
      idPedido: 3,
      tipo: 'PARCIAL',
      montoReembolso: '134.10',
      motivo: 'Talla',
      estadoPedido: 'DEVUELTO_PARCIAL',
      fecha: '2026-11-01T15:30:00.000Z',
    });
    const [nombre, parametros] = vi.mocked(executeSp).mock.calls[0]!;
    expect(nombre).toBe('SP_Pedidos_RegistrarDevolucion');
    expect(parametros).toContainEqual(
      expect.objectContaining({
        nombre: 'Lineas',
        valor: '[{"idPedidoDetalle":10,"cantidad":1}]',
      }),
    );
  });

  it('falla si el SP no devuelve la devolución', async () => {
    // Arrange
    vi.mocked(executeSp).mockResolvedValue({ filas: [], resultSets: [], returnValue: 0 });

    // Act
    const accion = registrarDevolucionSp.registrar({
      idSolicitante: 2,
      idPedido: 3,
      motivo: 'Talla',
      lineas: [{ idPedidoDetalle: 10, cantidad: 1 }],
    });

    // Assert
    await expect(accion).rejects.toThrow(
      'SP_Pedidos_RegistrarDevolucion no devolvió la devolución',
    );
  });
});
