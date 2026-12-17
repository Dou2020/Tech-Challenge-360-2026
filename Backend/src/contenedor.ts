import { logger } from './config/logger.js';
import { crearPedidos } from './features/pedidos/pedidos.modulo.js';
import { crearSistema } from './features/sistema/sistema.modulo.js';
import type { HttpComun } from './http/comun.js';
import { crearAutenticacion } from './http/middlewares/authenticate.js';
import { crearTransmisorEventos } from './http/sse/transmitir.js';
import { correo } from './infraestructura/correo/correo.js';
import { cache } from './infraestructura/redis/cache.js';
import { eventos } from './infraestructura/redis/eventos.js';
import { revocacion } from './infraestructura/redis/revocacion.redis.js';
import { verificadorTokens } from './infraestructura/seguridad/tokens.js';
import type { PuertosComunes } from './nucleo/puertos/index.js';

/*
 * Raíz de composición: el único lugar que conoce a la vez los puertos y sus implementaciones.
 * Las conexiones (pool de SQL Server, cliente de Redis, suscriptor de eventos, transporte de
 * correo) son instancias únicas del proceso y no se crean aquí: este archivo solo las conecta,
 * así que llamarlo varias veces (cada createApp() de las pruebas) no abre conexiones nuevas.
 */

/** Puertos transversales con su implementación real. */
export function crearPuertos(): PuertosComunes {
  return {
    cache,
    eventos,
    correo,
    revocacion,
    tokens: verificadorTokens,
    registro: logger,
    reloj: { ahora: () => new Date() },
  };
}

/** Piezas HTTP que dependen de puertos (autenticación y streams SSE). */
export function crearHttp(puertos: PuertosComunes): HttpComun {
  return {
    ...crearAutenticacion({ tokens: puertos.tokens, revocacion: puertos.revocacion }),
    transmitirEventos: crearTransmisorEventos({
      suscribir: (oyente) => puertos.eventos.suscribir(oyente),
      estaRevocado: (usuario) => puertos.revocacion.estaRevocado(usuario),
    }),
  };
}

export function crearContenedor() {
  const puertos = crearPuertos();
  const http = crearHttp(puertos);
  const features = {
    sistema: crearSistema(puertos),
    pedidos: crearPedidos(puertos, http),
  };
  return { puertos, http, features };
}

export type Contenedor = ReturnType<typeof crearContenedor>;
