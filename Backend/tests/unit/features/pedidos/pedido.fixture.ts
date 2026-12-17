import {
  armarDetalle,
  type ResultadoDetallePedidoSp,
} from '../../../../src/features/pedidos/compartido/pedido.sp.js';

/** Filas del detalle de un pedido tal como las devuelve el SP, y su DTO. */
export const FECHA = new Date('2026-11-01T15:30:00.000Z');

export const detalleSp: ResultadoDetallePedidoSp = {
  pedido: {
    IDPedido: 3,
    NumeroPedido: 'SC-3',
    IDUsuario: 6,
    Cliente: 'Ana López',
    CorreoCliente: 'a@x.gt',
    Estado: 'PAGADO',
    NombreEstado: 'Pagado',
    EsFinal: false,
    IDDireccion: 5,
    DireccionEntrega: 'Zona 1',
    IDMetodoEnvio: 1,
    MetodoEnvio: 'Estándar',
    DiasEstimados: 3,
    IDCupon: null,
    CodigoCupon: null,
    Subtotal: 200,
    Descuento: 0,
    CostoEnvio: 25,
    MontoIVA: 24.11,
    Total: 225,
    MontoReembolsado: 0,
    IDPago: 1,
    MetodoPago: 'TARJETA',
    MontoPago: 225,
    EstadoPago: 'APROBADO',
    ReferenciaTransaccion: 'SIM-AB',
    FechaPago: FECHA,
    FechaCreacion: FECHA,
  },
  lineas: [
    {
      IDPedidoDetalle: 10,
      IDVariante: 4,
      SKU: 'S1',
      NombreProducto: 'Camiseta',
      DescripcionVariante: 'M',
      Cantidad: 2,
      PrecioUnitario: 100,
      DescuentoLinea: 0,
      Subtotal: 200,
      CantidadDevuelta: 0,
      CantidadDevolvible: 0,
    },
  ],
  transiciones: [{ CodigoEstado: 'EN_PREPARACION', NombreEstado: 'En preparación', Via: 'ESTADO' }],
};

export const detalle = armarDetalle(detalleSp);
