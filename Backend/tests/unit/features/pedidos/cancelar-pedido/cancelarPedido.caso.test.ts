import { describe, expect, it, vi } from 'vitest';
import {
  crearCancelarPedido,
  type PuertosCancelarPedido,
} from '../../../../../src/features/pedidos/cancelar-pedido/cancelarPedido.caso.js';
import { crearAvisosPedido } from '../../../../../src/features/pedidos/compartido/avisosPedido.js';
import { detalle } from '../pedido.fixture.js';

function preparar() {
  const cancelar = vi.fn<PuertosCancelarPedido['pedidos']['cancelar']>();
  const cache = { invalidar: vi.fn() };
  const eventos = { publicar: vi.fn() };
  const avisos = crearAvisosPedido({ cache, eventos, reloj: { ahora: () => new Date() } });
  return { cancelar, cache, eventos, caso: crearCancelarPedido({ pedidos: { cancelar }, avisos }) };
}

describe('cancelarPedido', () => {
  it('cancelar devuelve el detalle, invalida reportes y publica el evento', async () => {
    // Arrange
    const { cancelar, cache, eventos, caso } = preparar();
    cancelar.mockResolvedValue(detalle);

    // Act
    const r = await caso({ idSolicitante: 6, idPedido: 3, motivo: null });

    // Assert
    expect(r).toBe(detalle);
    expect(cancelar).toHaveBeenCalledWith({ idSolicitante: 6, idPedido: 3, motivo: null });
    expect(cache.invalidar).toHaveBeenCalledWith('reportes');
    expect(eventos.publicar).toHaveBeenCalledWith(
      expect.objectContaining({ tipo: 'CANCELADO', idPedido: 3, idUsuario: 6, estado: 'PAGADO' }),
    );
    expect(cache.invalidar.mock.invocationCallOrder[0]).toBeLessThan(
      eventos.publicar.mock.invocationCallOrder[0]!,
    );
  });

  it('si el SP falla (409) no invalida la caché', async () => {
    // Arrange
    const { cancelar, cache, eventos, caso } = preparar();
    cancelar.mockRejectedValue(new Error('50040'));

    // Act
    const accion = caso({ idSolicitante: 6, idPedido: 3, motivo: null });

    // Assert
    await expect(accion).rejects.toThrow('50040');
    expect(cache.invalidar).not.toHaveBeenCalled();
    expect(eventos.publicar).not.toHaveBeenCalled();
  });
});
