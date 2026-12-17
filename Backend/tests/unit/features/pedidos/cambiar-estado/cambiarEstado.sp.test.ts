import { describe, expect, it, vi } from 'vitest';
import { cambiarEstadoSp } from '../../../../../src/features/pedidos/cambiar-estado/cambiarEstado.sp.js';
import { executeSp } from '../../../../../src/infraestructura/sqlserver/executeSp.js';
import { detalle, detalleSp } from '../pedido.fixture.js';

vi.mock('../../../../../src/infraestructura/sqlserver/executeSp.js', () => ({
  executeSp: vi.fn(),
}));

describe('cambiarEstadoSp', () => {
  it('llama a SP_Pedidos_CambiarEstado con el código y el comentario y devuelve el detalle', async () => {
    // Arrange
    vi.mocked(executeSp).mockResolvedValue({
      filas: [detalleSp.pedido],
      resultSets: [[detalleSp.pedido], detalleSp.lineas, detalleSp.transiciones],
      returnValue: 0,
    });

    // Act
    const r = await cambiarEstadoSp.cambiarEstado({
      idSolicitante: 2,
      idPedido: 3,
      estado: 'EN_PREPARACION',
      comentario: 'ok',
    });

    // Assert
    expect(r).toEqual(detalle);
    const [nombre, parametros] = vi.mocked(executeSp).mock.calls[0]!;
    expect(nombre).toBe('SP_Pedidos_CambiarEstado');
    expect(parametros).toEqual([
      expect.objectContaining({ nombre: 'IDUsuarioSolicitante', valor: 2 }),
      expect.objectContaining({ nombre: 'IDPedido', valor: 3 }),
      expect.objectContaining({ nombre: 'CodigoEstado', valor: 'EN_PREPARACION' }),
      expect.objectContaining({ nombre: 'Comentario', valor: 'ok' }),
    ]);
  });
});
