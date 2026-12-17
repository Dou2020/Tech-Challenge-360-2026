/*
 * DTOs de pedidos: lo que reciben los casos de uso de sus adaptadores y lo que responde la API
 * (montos como string con 2 decimales y fechas ISO 8601 UTC).
 */

export interface LineaDevolucion {
  idPedidoDetalle: number;
  cantidad: number;
}

export interface PedidoResumen {
  idPedido: number;
  numeroPedido: string;
  idUsuario: number;
  cliente: string;
  correoCliente: string;
  estado: string;
  nombreEstado: string;
  subtotal: string;
  descuento: string;
  costoEnvio: string;
  total: string;
  cantidadLineas: number;
  cantidadUnidades: number;
  fechaCreacion: string;
}

export interface LineaPedido {
  idPedidoDetalle: number;
  idVariante: number;
  sku: string;
  nombreProducto: string;
  variante: string | null;
  cantidad: number;
  precioUnitario: string;
  descuentoLinea: string;
  subtotal: string;
  cantidadDevuelta: number;
  cantidadDevolvible: number;
}

export interface TransicionPosible {
  estado: string;
  nombre: string;
  via: 'ESTADO' | 'CANCELAR' | 'DEVOLUCION';
}

export interface PedidoDetalle {
  idPedido: number;
  numeroPedido: string;
  idUsuario: number;
  cliente: string;
  correoCliente: string;
  estado: string;
  nombreEstado: string;
  esFinal: boolean;
  /** En un retiro en sucursal `idDireccion` es null y `entrega` describe la sucursal. */
  direccion: { idDireccion: number | null; entrega: string };
  retiroEnSucursal: boolean;
  sucursal: { idSucursal: number; nombre: string } | null;
  metodoEnvio: { idMetodoEnvio: number; nombre: string; diasEstimados: number };
  cupon: { idCupon: number; codigo: string } | null;
  subtotal: string;
  descuento: string;
  costoEnvio: string;
  montoIVA: string;
  total: string;
  montoReembolsado: string;
  pago: {
    idPago: number;
    metodoPago: string;
    monto: string;
    estado: string;
    referencia: string;
    fecha: string;
  };
  fechaCreacion: string;
  lineas: LineaPedido[];
  transiciones: TransicionPosible[];
}

export interface EstadosPedido {
  estados: { codigo: string; nombre: string; esFinal: boolean }[];
  transiciones: {
    origen: string;
    destino: string;
    rol: string;
    permitida: boolean;
    via: string;
  }[];
}

export interface CambioEstado {
  idHistorialEstadoPedido: number;
  idPedido: number;
  estadoAnterior: { codigo: string; nombre: string } | null;
  estadoNuevo: { codigo: string; nombre: string };
  idUsuario: number;
  usuario: string;
  comentario: string | null;
  fecha: string;
}

export interface Devolucion {
  idDevolucion: number;
  idPedido: number;
  tipo: string;
  motivo: string;
  montoReembolso: string;
  idUsuario: number;
  usuario: string;
  fecha: string;
  lineas: {
    idDevolucionDetalle: number;
    idPedidoDetalle: number;
    sku: string;
    nombreProducto: string;
    variante: string | null;
    cantidad: number;
    montoReembolso: string;
  }[];
}

export interface DevolucionRegistrada {
  idDevolucion: number;
  idPedido: number;
  tipo: string;
  montoReembolso: string;
  motivo: string;
  estadoPedido: string;
  fecha: string;
}
