import { describe, expect, it, vi } from 'vitest';
import { cancelarPedidoSp } from '../../../../../src/features/pedidos/cancelar-pedido/cancelarPedido.sp.js';
import { executeSp } from '../../../../../src/infraestructura/sqlserver/executeSp.js';
import { detalle, detalleSp } from '../pedido.fixture.js';

vi.mock('../../../../../src/infraestructura/sqlserver/executeSp.js', () => ({
  executeSp: vi.fn(),
}));

describe('cancelarPedidoSp', () => {
  it('llama a SP_Pedidos_Cancelar con el motivo y devuelve el detalle', async () => {
    // Arrange
    vi.mocked(executeSp).mockResolvedValue({
      filas: [detalleSp.pedido],
      resultSets: [[detalleSp.pedido], detalleSp.lineas, detalleSp.transiciones],
      returnValue: 0,
    });

    // Act
    const r = await cancelarPedidoSp.cancelar({ idSolicitante: 6, idPedido: 3, motivo: 'Ya no' });

    // Assert
    expect(r).toEqual(detalle);
    const [nombre, parametros] = vi.mocked(executeSp).mock.calls[0]!;
    expect(nombre).toBe('SP_Pedidos_Cancelar');
    expect(parametros).toEqual([
      expect.objectContaining({ nombre: 'IDUsuarioSolicitante', valor: 6 }),
      expect.objectContaining({ nombre: 'IDPedido', valor: 3 }),
      expect.objectContaining({ nombre: 'Motivo', valor: 'Ya no' }),
    ]);
  });
});
