import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  camposPaginacion,
  codigoPostalOpcional,
  esquemaMonto,
  telefonoObligatorio,
} from '../../../src/http/esquemas.js';

describe('telefonoObligatorio', () => {
  it.each(['22223333', '2222-3333', '+502 2222 3333', ' 2222-3333 '])('acepta %s', (valor) => {
    // Act
    const resultado = telefonoObligatorio(20).safeParse(valor);

    // Assert
    expect(resultado.success).toBe(true);
  });

  it('recorta los espacios del extremo', () => {
    // Act
    const resultado = telefonoObligatorio(20).parse(' 2222-3333 ');

    // Assert
    expect(resultado).toBe('2222-3333');
  });

  it.each([
    ['vacío', ''],
    ['con letras', '2222-abcd'],
    ['de 7 dígitos', '1234567'],
    ['que supera el máximo', '1'.repeat(21)],
    ['no es texto', 22223333],
  ])('rechaza un teléfono %s', (_caso, valor) => {
    // Act
    const resultado = telefonoObligatorio(20).safeParse(valor);

    // Assert
    expect(resultado.success).toBe(false);
  });
});

describe('codigoPostalOpcional', () => {
  it('acepta 5 dígitos', () => {
    // Act
    const resultado = codigoPostalOpcional(10).parse('01010');

    // Assert
    expect(resultado).toBe('01010');
  });

  it.each([
    ['ausente', undefined],
    ['null', null],
    ['vacío', ''],
    ['solo espacios', '   '],
  ])('%s se guarda como null', (_caso, valor) => {
    // Act
    const resultado = codigoPostalOpcional(10).parse(valor);

    // Assert
    expect(resultado).toBeNull();
  });

  it.each([
    ['de 4 dígitos', '0101'],
    ['de 6 dígitos', '010101'],
    ['con letras', 'AB123'],
    ['más largo que el máximo', '1'.repeat(11)],
  ])('rechaza un código %s', (_caso, valor) => {
    // Act
    const resultado = codigoPostalOpcional(10).safeParse(valor);

    // Assert
    expect(resultado.success).toBe(false);
  });
});

describe('camposPaginacion', () => {
  const esquema = z.object({
    q: z.string().optional(),
    ...camposPaginacion(['precio', 'nombre'], 'nombre:asc'),
  });

  it('aplica los valores por defecto y convierte page y pageSize', () => {
    expect(esquema.parse({})).toEqual({ page: 1, pageSize: 20, sort: 'nombre:asc' });
    expect(esquema.parse({ page: '3', pageSize: '50', sort: 'precio:desc' })).toEqual({
      page: 3,
      pageSize: 50,
      sort: 'precio:desc',
    });
  });

  it('rechaza pageSize mayor que 100, page 0 y campos de orden fuera de la lista', () => {
    expect(esquema.safeParse({ pageSize: '101' }).success).toBe(false);
    expect(esquema.safeParse({ page: '0' }).success).toBe(false);
    expect(esquema.safeParse({ sort: 'IDProducto:asc' }).success).toBe(false);
    expect(esquema.safeParse({ sort: 'precio' }).success).toBe(false);
    expect(esquema.safeParse({ sort: 'precio:asc; DROP TABLE Pedido' }).success).toBe(false);
  });
});

describe('montos', () => {
  it('acepta montos de entrada con hasta 2 decimales y rechaza el resto', () => {
    expect(esquemaMonto.parse('149.00')).toBe(149);
    expect(esquemaMonto.parse('149.5')).toBe(149.5);
    for (const invalido of ['-1', '1.234', '12345678901', 'abc', '', '1e3']) {
      expect(esquemaMonto.safeParse(invalido).success).toBe(false);
    }
  });
});
