import { describe, expect, it, vi } from 'vitest';
import {
  crearRegistrarDevolucion,
  type PuertosRegistrarDevolucion,
} from '../../../../../src/features/pedidos/registrar-devolucion/registrarDevolucion.caso.js';
import { detalle } from '../pedido.fixture.js';

const DEVOLUCION = {
  idDevolucion: 77,
  idPedido: 3,
  tipo: 'PARCIAL',
  montoReembolso: '134.10',
  motivo: 'Talla',
  estadoPedido: 'DEVUELTO_PARCIAL',
  fecha: '2026-11-01T15:30:00.000Z',
};

const COMANDO = {
  idSolicitante: 2,
  idPedido: 3,
  motivo: 'Talla',
  lineas: [{ idPedidoDetalle: 10, cantidad: 1 }],
};

function preparar() {
  const registrar = vi
    .fn<PuertosRegistrarDevolucion['devoluciones']['registrar']>()
    .mockResolvedValue(DEVOLUCION);
  const obtener = vi.fn<PuertosRegistrarDevolucion['pedidos']['obtener']>();
  const cache = { invalidar: vi.fn() };
  const eventos = { publicar: vi.fn() };
  const registro = { error: vi.fn() };
  const caso = crearRegistrarDevolucion({
    devoluciones: { registrar },
    pedidos: { obtener },
    cache,
    eventos,
    registro,
    reloj: { ahora: () => new Date('2026-11-08T12:00:00.000Z') },
  });
  return { registrar, obtener, cache, eventos, registro, caso };
}

describe('registrarDevolucion', () => {
  it('registrarDevolucion invalida reportes y publica el evento con el dueño del pedido', async () => {
    // Arrange
    const { registrar, obtener, cache, eventos, caso } = preparar();
    obtener.mockResolvedValue(detalle);

    // Act
    const r = await caso(COMANDO);

    // Assert
    expect(r).toBe(DEVOLUCION);
    expect(registrar).toHaveBeenCalledWith(COMANDO);
    expect(cache.invalidar).toHaveBeenCalledWith('reportes');
    expect(obtener).toHaveBeenCalledWith(2, 3);
    expect(eventos.publicar).toHaveBeenCalledWith({
      tipo: 'DEVOLUCION',
      idPedido: 3,
      idUsuario: 6,
      estado: 'DEVUELTO_PARCIAL',
      fecha: '2026-11-08T12:00:00.000Z',
    });
  });

  it('registrarDevolucion: si no se puede leer el dueño, responde igual y no publica', async () => {
    // Arrange
    const { obtener, cache, eventos, registro, caso } = preparar();
    const fallo = new Error('SQL caído');
    obtener.mockRejectedValue(fallo);

    // Act
    const r = await caso(COMANDO);

    // Assert
    expect(r.idDevolucion).toBe(77);
    expect(cache.invalidar).toHaveBeenCalledWith('reportes');
    expect(eventos.publicar).not.toHaveBeenCalled();
    expect(registro.error).toHaveBeenCalledWith(
      { err: fallo, idPedido: 3 },
      'No se pudo avisar la devolución',
    );
  });

  it('si el SP rechaza la devolución no invalida la caché ni publica', async () => {
    // Arrange
    const { registrar, cache, eventos, caso } = preparar();
    registrar.mockRejectedValue(new Error('50042'));

    // Act
    const accion = caso(COMANDO);

    // Assert
    await expect(accion).rejects.toThrow('50042');
    expect(cache.invalidar).not.toHaveBeenCalled();
    expect(eventos.publicar).not.toHaveBeenCalled();
  });
});
