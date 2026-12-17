import { describe, expect, it } from 'vitest';
import { crearStreamPedidos } from '../../../../../src/features/pedidos/stream-pedidos/streamPedidos.caso.js';

describe('streamPedidos', () => {
  it.each([
    ['Cliente', 6, true],
    ['Cliente', 7, false],
    ['Operador', 7, true],
    ['Administrador', 7, true],
  ] as const)(
    'filtroEventos: %s con idUsuario %i ve el evento de un pedido del usuario 6 → %s',
    (rol, idUsuario, esperado) => {
      // Arrange
      const filtro = crearStreamPedidos()({ idUsuario, rol, jti: 'j', sid: 's', iat: 1, exp: 2 });

      // Act
      const visto = filtro({
        tipo: 'ESTADO',
        idPedido: 3,
        idUsuario: 6,
        estado: 'EN_PREPARACION',
        fecha: '2026-11-08T12:00:00.000Z',
      });

      // Assert
      expect(visto).toBe(esperado);
    },
  );
});
