import type { Registro } from '../../../nucleo/puertos/registro.js';
import type { Reloj } from '../../../nucleo/puertos/reloj.js';

export type EstadoDependencia = 'up' | 'down';

export interface EstadoSistema {
  /** ok: todo responde; degradado: SQL Server responde pero Redis no; caido: SQL Server no responde. */
  status: 'ok' | 'degradado' | 'caido';
  sqlServer: EstadoDependencia;
  redis: EstadoDependencia;
  timestamp: string;
}

export interface PuertosVerificarEstado {
  sqlServer: { verificar(): Promise<unknown> };
  redis: {
    /** false mientras el cliente reconecta: no se espera a que vuelva. */
    disponible(): boolean;
    verificar(): Promise<unknown>;
  };
  registro: Pick<Registro, 'warn'>;
  reloj: Reloj;
}

/** Caso de uso de GET /api/health: estado de SQL Server y de Redis. */
export function crearVerificarEstado({
  sqlServer,
  redis,
  registro,
  reloj,
}: PuertosVerificarEstado) {
  async function verificar(
    nombre: string,
    comprobar: () => Promise<unknown>,
  ): Promise<EstadoDependencia> {
    try {
      await comprobar();
      return 'up';
    } catch (error) {
      registro.warn({ err: error }, `Health check: ${nombre} no responde`);
      return 'down';
    }
  }

  return async (): Promise<EstadoSistema> => {
    const [estadoSqlServer, estadoRedis] = await Promise.all([
      verificar('SQL Server', () => sqlServer.verificar()),
      redis.disponible()
        ? verificar('Redis', () => redis.verificar())
        : Promise.resolve<EstadoDependencia>('down'),
    ]);

    const status =
      estadoSqlServer === 'down' ? 'caido' : estadoRedis === 'down' ? 'degradado' : 'ok';
    return {
      status,
      sqlServer: estadoSqlServer,
      redis: estadoRedis,
      timestamp: reloj.ahora().toISOString(),
    };
  };
}

export type VerificarEstado = ReturnType<typeof crearVerificarEstado>;
