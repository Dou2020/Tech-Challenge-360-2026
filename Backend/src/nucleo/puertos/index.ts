import type { Cache } from './cache.js';
import type { Correo } from './correo.js';
import type { PublicadorEventos, SuscriptorEventos } from './eventos.js';
import type { Registro } from './registro.js';
import type { Reloj } from './reloj.js';
import type { RevocacionSesiones } from './revocacion.js';
import type { VerificadorTokens } from './tokens.js';

export type { Cache, NamespaceCache, ResultadoCache } from './cache.js';
export type { Correo, MensajeCorreo } from './correo.js';
export type { PublicadorEventos, SuscriptorEventos } from './eventos.js';
export type { Registro } from './registro.js';
export type { Reloj } from './reloj.js';
export type { RevocacionSesiones } from './revocacion.js';
export type { VerificadorTokens } from './tokens.js';

/** Puertos transversales que la raíz de composición entrega a cada feature. */
export interface PuertosComunes {
  cache: Cache;
  eventos: PublicadorEventos & SuscriptorEventos;
  correo: Correo;
  revocacion: RevocacionSesiones;
  tokens: VerificadorTokens;
  registro: Registro;
  reloj: Reloj;
}
