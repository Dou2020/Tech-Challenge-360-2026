import { describe, expect, it, vi } from 'vitest';
import {
  crearCambiarEstado,
  type PuertosCambiarEstado,
} from '../../../../../src/features/pedidos/cambiar-estado/cambiarEstado.caso.js';
import { crearAvisosPedido } from '../../../../../src/features/pedidos/compartido/avisosPedido.js';
import { detalle } from '../pedido.fixture.js';

describe('cambiarEstado', () => {
  it('cambiarEstado devuelve el detalle, invalida reportes y publica el evento', async () => {
    // Arrange
    const cambiarEstado = vi
      .fn<PuertosCambiarEstado['pedidos']['cambiarEstado']>()
      .mockResolvedValue(detalle);
    const cache = { invalidar: vi.fn() };
    const eventos = { publicar: vi.fn() };
    const avisos = crearAvisosPedido({ cache, eventos, reloj: { ahora: () => new Date() } });
    const caso = crearCambiarEstado({ pedidos: { cambiarEstado }, avisos });
    const comando = { idSolicitante: 2, idPedido: 3, estado: 'EN_PREPARACION', comentario: null };

    // Act
    const r = await caso(comando);

    // Assert
    expect(r).toBe(detalle);
    expect(cambiarEstado).toHaveBeenCalledWith(comando);
    expect(cache.invalidar).toHaveBeenCalledWith('reportes');
    expect(eventos.publicar).toHaveBeenCalledWith(
      expect.objectContaining({ tipo: 'ESTADO', idPedido: 3, idUsuario: 6, estado: 'PAGADO' }),
    );
    expect(cache.invalidar.mock.invocationCallOrder[0]).toBeLessThan(
      eventos.publicar.mock.invocationCallOrder[0]!,
    );
  });
});
