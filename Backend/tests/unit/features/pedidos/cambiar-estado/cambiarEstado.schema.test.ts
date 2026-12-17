import { describe, expect, it } from 'vitest';
import { cambiarEstadoBody } from '../../../../../src/features/pedidos/cambiar-estado/cambiarEstado.schema.js';

describe('cambiarEstadoBody', () => {
  it('cambiarEstadoBody normaliza el código a mayúsculas', () => {
    // Act
    const r = cambiarEstadoBody.parse({ estado: 'despachado', comentario: ' ' });

    // Assert
    expect(r).toEqual({ estado: 'DESPACHADO', comentario: null });
  });
});
