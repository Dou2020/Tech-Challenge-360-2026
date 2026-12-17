import { describe, expect, it, vi } from 'vitest';
import { crearAvisosPedido } from '../../../../../src/features/pedidos/compartido/avisosPedido.js';

describe('crearAvisosPedido', () => {
  it('invalida los reportes antes de publicar el evento con el dueño y la hora del reloj', async () => {
    // Arrange
    const cache = { invalidar: vi.fn() };
    const eventos = { publicar: vi.fn() };
    const avisos = crearAvisosPedido({
      cache,
      eventos,
      reloj: { ahora: () => new Date('2026-11-08T12:00:00.000Z') },
    });
    const pedido = { idPedido: 3, idUsuario: 6, estado: 'CANCELADO' };

    // Act
    const devuelto = await avisos.cambio('CANCELADO', pedido);

    // Assert
    expect(devuelto).toBe(pedido);
    expect(cache.invalidar).toHaveBeenCalledWith('reportes');
    expect(eventos.publicar).toHaveBeenCalledWith({
      tipo: 'CANCELADO',
      idPedido: 3,
      idUsuario: 6,
      estado: 'CANCELADO',
      fecha: '2026-11-08T12:00:00.000Z',
    });
    expect(cache.invalidar.mock.invocationCallOrder[0]).toBeLessThan(
      eventos.publicar.mock.invocationCallOrder[0]!,
    );
  });
});
