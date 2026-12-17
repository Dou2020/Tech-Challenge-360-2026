import { describe, expect, it } from 'vitest';
import { devolucionBody } from '../../../../../src/features/pedidos/registrar-devolucion/registrarDevolucion.schema.js';

describe('devolucionBody', () => {
  it.each([
    ['sin líneas', { motivo: 'x', lineas: [] }],
    ['cantidad 0', { motivo: 'x', lineas: [{ idPedidoDetalle: 1, cantidad: 0 }] }],
    ['sin motivo', { motivo: '', lineas: [{ idPedidoDetalle: 1, cantidad: 1 }] }],
  ])('devolucionBody rechaza %s', (_caso, cuerpo) => {
    // Act
    const r = devolucionBody.safeParse(cuerpo);

    // Assert
    expect(r.success).toBe(false);
  });
});
