import { describe, expect, it, vi } from 'vitest';
import {
  crearVerificarEstado,
  type PuertosVerificarEstado,
} from '../../../../../src/features/sistema/verificar-estado/verificarEstado.caso.js';

const AHORA = new Date('2026-11-02T20:00:00.000Z');

function puertos({
  sqlServer = () => Promise.resolve(undefined),
  redisDisponible = true,
  redis = () => Promise.resolve('PONG'),
}: {
  sqlServer?: () => Promise<unknown>;
  redisDisponible?: boolean;
  redis?: () => Promise<unknown>;
} = {}) {
  return {
    sqlServer: { verificar: vi.fn(sqlServer) },
    redis: { disponible: vi.fn(() => redisDisponible), verificar: vi.fn(redis) },
    registro: { warn: vi.fn() },
    reloj: { ahora: () => AHORA },
  } satisfies PuertosVerificarEstado;
}

describe('verificarEstado', () => {
  it('todo arriba → ok', async () => {
    // Arrange
    const verificarEstado = crearVerificarEstado(puertos());

    // Act
    const estado = await verificarEstado();

    // Assert
    expect(estado).toEqual({
      status: 'ok',
      sqlServer: 'up',
      redis: 'up',
      timestamp: '2026-11-02T20:00:00.000Z',
    });
  });

  it('Redis desconectado → degradado, sin hacer ping', async () => {
    // Arrange
    const p = puertos({ redisDisponible: false });
    const verificarEstado = crearVerificarEstado(p);

    // Act
    const estado = await verificarEstado();

    // Assert
    expect(estado).toMatchObject({ status: 'degradado', sqlServer: 'up', redis: 'down' });
    expect(p.redis.verificar).not.toHaveBeenCalled();
  });

  it('el ping a Redis falla → degradado', async () => {
    // Arrange
    const p = puertos({ redis: () => Promise.reject(new Error('timeout')) });
    const verificarEstado = crearVerificarEstado(p);

    // Act
    const estado = await verificarEstado();

    // Assert
    expect(estado).toMatchObject({ status: 'degradado', redis: 'down' });
    expect(p.registro.warn).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      'Health check: Redis no responde',
    );
  });

  it('SQL Server caído → caido aunque Redis responda', async () => {
    // Arrange
    const verificarEstado = crearVerificarEstado(
      puertos({ sqlServer: () => Promise.reject(new Error('login failed')) }),
    );

    // Act
    const estado = await verificarEstado();

    // Assert
    expect(estado).toMatchObject({ status: 'caido', sqlServer: 'down', redis: 'up' });
  });
});
