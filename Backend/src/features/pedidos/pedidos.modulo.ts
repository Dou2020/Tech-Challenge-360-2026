import { Router } from 'express';
import type { HttpComun } from '../../http/comun.js';
import type { PuertosComunes } from '../../nucleo/puertos/index.js';
import { crearCambiarEstado } from './cambiar-estado/cambiarEstado.caso.js';
import { registrarCambiarEstado } from './cambiar-estado/cambiarEstado.endpoint.js';
import { cambiarEstadoSp } from './cambiar-estado/cambiarEstado.sp.js';
import { crearCancelarPedido } from './cancelar-pedido/cancelarPedido.caso.js';
import { registrarCancelarPedido } from './cancelar-pedido/cancelarPedido.endpoint.js';
import { cancelarPedidoSp } from './cancelar-pedido/cancelarPedido.sp.js';
import { crearAvisosPedido } from './compartido/avisosPedido.js';
import { detallePedidoSp } from './compartido/pedido.sp.js';
import { crearHistorialPedido } from './historial-pedido/historialPedido.caso.js';
import { registrarHistorialPedido } from './historial-pedido/historialPedido.endpoint.js';
import { historialPedidoSp } from './historial-pedido/historialPedido.sp.js';
import { crearListarDevoluciones } from './listar-devoluciones/listarDevoluciones.caso.js';
import { registrarListarDevoluciones } from './listar-devoluciones/listarDevoluciones.endpoint.js';
import { listarDevolucionesSp } from './listar-devoluciones/listarDevoluciones.sp.js';
import { crearListarEstados } from './listar-estados/listarEstados.caso.js';
import { registrarListarEstados } from './listar-estados/listarEstados.endpoint.js';
import { listarEstadosSp } from './listar-estados/listarEstados.sp.js';
import { crearListarPedidos } from './listar-pedidos/listarPedidos.caso.js';
import { registrarListarPedidos } from './listar-pedidos/listarPedidos.endpoint.js';
import { listarPedidosSp } from './listar-pedidos/listarPedidos.sp.js';
import { crearObtenerPedido } from './obtener-pedido/obtenerPedido.caso.js';
import { registrarObtenerPedido } from './obtener-pedido/obtenerPedido.endpoint.js';
import { crearRegistrarDevolucion } from './registrar-devolucion/registrarDevolucion.caso.js';
import { registrarRegistrarDevolucion } from './registrar-devolucion/registrarDevolucion.endpoint.js';
import { registrarDevolucionSp } from './registrar-devolucion/registrarDevolucion.sp.js';
import { crearStreamPedidos } from './stream-pedidos/streamPedidos.caso.js';
import { registrarStreamPedidos } from './stream-pedidos/streamPedidos.endpoint.js';

/*
 * Feature pedidos, montada en /api/pedidos. El Cliente solo alcanza sus pedidos (el SP responde
 * 404 con uno ajeno); Operador y Administrador, todos. Cambiar el estado y devolver son del
 * personal. El estado, la existencia, el cupón y el reembolso los decide cada SP en su
 * transacción; nada de esta feature se cachea.
 */
export function crearPedidos(puertos: PuertosComunes, http: HttpComun): { routes: Router } {
  const avisos = crearAvisosPedido(puertos);
  const routes = Router();
  routes.use(http.authenticate);

  // /estados y /stream van antes de /:id para que no se lean como un id.
  registrarListarEstados(routes, crearListarEstados({ pedidos: listarEstadosSp }));
  registrarStreamPedidos(routes, crearStreamPedidos(), http.transmitirEventos);
  registrarListarPedidos(routes, crearListarPedidos({ pedidos: listarPedidosSp }));
  registrarObtenerPedido(routes, crearObtenerPedido({ pedidos: detallePedidoSp }));
  registrarHistorialPedido(routes, crearHistorialPedido({ pedidos: historialPedidoSp }));
  registrarCancelarPedido(routes, crearCancelarPedido({ pedidos: cancelarPedidoSp, avisos }));
  registrarCambiarEstado(routes, crearCambiarEstado({ pedidos: cambiarEstadoSp, avisos }));
  registrarListarDevoluciones(routes, crearListarDevoluciones({ pedidos: listarDevolucionesSp }));
  registrarRegistrarDevolucion(
    routes,
    crearRegistrarDevolucion({
      devoluciones: registrarDevolucionSp,
      pedidos: detallePedidoSp,
      cache: puertos.cache,
      eventos: puertos.eventos,
      registro: puertos.registro,
      reloj: puertos.reloj,
    }),
  );

  return { routes };
}
