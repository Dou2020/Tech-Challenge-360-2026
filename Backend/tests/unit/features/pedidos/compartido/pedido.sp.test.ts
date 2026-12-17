import { describe, expect, it, vi } from 'vitest';
import {
  armarDetalle,
  detallePedidoSp,
  type ResultadoDetallePedidoSp,
} from '../../../../../src/features/pedidos/compartido/pedido.sp.js';
import { executeSp } from '../../../../../src/infraestructura/sqlserver/executeSp.js';
import { detalleSp } from '../pedido.fixture.js';

vi.mock('../../../../../src/infraestructura/sqlserver/executeSp.js', () => ({
  executeSp: vi.fn(),
}));

describe('armarDetalle', () => {
  it('ensambla pedido, líneas congeladas y transiciones con montos string', () => {
    // Act
    const detalle = armarDetalle(detalleSp);

    // Assert
    expect(detalle).toMatchObject({
      idPedido: 3,
      total: '225.00',
      cupon: null,
      pago: { estado: 'APROBADO', monto: '225.00', fecha: '2026-11-01T15:30:00.000Z' },
      direccion: { idDireccion: 5, entrega: 'Zona 1' },
      lineas: [{ idPedidoDetalle: 10, precioUnitario: '100.00', subtotal: '200.00' }],
      transiciones: [{ estado: 'EN_PREPARACION', via: 'ESTADO' }],
    });
  });

  it('un retiro en sucursal trae la sucursal y la dirección en null', () => {
    // Arrange
    const retiro: ResultadoDetallePedidoSp = {
      ...detalleSp,
      pedido: {
        ...detalleSp.pedido,
        IDDireccion: null,
        DireccionEntrega: 'Recoger en Sucursal Zona 10: 6a. avenida',
        IDSucursal: 1,
        Sucursal: 'Sucursal Zona 10',
        RetiroEnSucursal: true,
      },
    };

    // Act
    const detalle = armarDetalle(retiro);

    // Assert
    expect(detalle).toMatchObject({
      retiroEnSucursal: true,
      sucursal: { idSucursal: 1, nombre: 'Sucursal Zona 10' },
      direccion: { idDireccion: null, entrega: 'Recoger en Sucursal Zona 10: 6a. avenida' },
    });
  });

  it('un envío a domicilio no es retiro y no tiene sucursal', () => {
    // Act
    const detalle = armarDetalle(detalleSp);

    // Assert
    expect(detalle).toMatchObject({ retiroEnSucursal: false, sucursal: null });
  });
});

describe('detallePedidoSp', () => {
  it('obtener lee los 3 result sets de SP_Pedidos_ObtenerPorId y devuelve el DTO', async () => {
    // Arrange
    vi.mocked(executeSp).mockResolvedValue({
      filas: [detalleSp.pedido],
      resultSets: [[detalleSp.pedido], detalleSp.lineas, detalleSp.transiciones],
      returnValue: 0,
    });

    // Act
    const detalle = await detallePedidoSp.obtener(2, 3);

    // Assert
    expect(vi.mocked(executeSp).mock.calls[0]![0]).toBe('SP_Pedidos_ObtenerPorId');
    expect(vi.mocked(executeSp).mock.calls[0]![1]).toEqual([
      expect.objectContaining({ nombre: 'IDUsuarioSolicitante', valor: 2 }),
      expect.objectContaining({ nombre: 'IDPedido', valor: 3 }),
    ]);
    expect(detalle).toEqual(armarDetalle(detalleSp));
  });

  it('falla si el SP no devuelve el pedido', async () => {
    // Arrange
    vi.mocked(executeSp).mockResolvedValue({ filas: [], resultSets: [[]], returnValue: 0 });

    // Act
    const accion = detallePedidoSp.obtener(2, 3);

    // Assert
    await expect(accion).rejects.toThrow('SP_Pedidos_ObtenerPorId no devolvió el pedido');
  });
});
