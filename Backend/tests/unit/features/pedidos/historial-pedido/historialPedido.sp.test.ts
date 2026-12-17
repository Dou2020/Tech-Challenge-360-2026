import { describe, expect, it, vi } from 'vitest';
import { historialPedidoSp } from '../../../../../src/features/pedidos/historial-pedido/historialPedido.sp.js';
import { executeSp } from '../../../../../src/infraestructura/sqlserver/executeSp.js';
import { FECHA } from '../pedido.fixture.js';

vi.mock('../../../../../src/infraestructura/sqlserver/executeSp.js', () => ({
  executeSp: vi.fn(),
}));

describe('historialPedidoSp', () => {
  it('historial deja el estado anterior en null en la fila de creación y da fechas ISO', async () => {
    // Arrange
    vi.mocked(executeSp).mockResolvedValue({
      filas: [
        {
          IDHistorialEstadoPedido: 1,
          IDPedido: 3,
          CodigoEstadoAnterior: null,
          EstadoAnterior: null,
          CodigoEstadoNuevo: 'PAGADO',
          EstadoNuevo: 'Pagado',
          IDUsuario: 6,
          Usuario: 'Ana',
          Comentario: null,
          Fecha: FECHA,
        },
        {
          IDHistorialEstadoPedido: 2,
          IDPedido: 3,
          CodigoEstadoAnterior: 'PAGADO',
          EstadoAnterior: 'Pagado',
          CodigoEstadoNuevo: 'EN_PREPARACION',
          EstadoNuevo: 'En preparación',
          IDUsuario: 2,
          Usuario: 'Operador',
          Comentario: 'ok',
          Fecha: FECHA,
        },
      ],
      resultSets: [],
      returnValue: 0,
    });

    // Act
    const historial = await historialPedidoSp.historial(2, 3);

    // Assert
    const [nombre, parametros] = vi.mocked(executeSp).mock.calls[0]!;
    expect(nombre).toBe('SP_Pedidos_ObtenerHistorialEstados');
    expect(parametros).toEqual([
      expect.objectContaining({ nombre: 'IDUsuarioSolicitante', valor: 2 }),
      expect.objectContaining({ nombre: 'IDPedido', valor: 3 }),
    ]);
    expect(historial[0]?.estadoAnterior).toBeNull();
    expect(historial[1]?.estadoAnterior).toEqual({ codigo: 'PAGADO', nombre: 'Pagado' });
    expect(historial[1]?.fecha).toBe('2026-11-01T15:30:00.000Z');
  });
});
