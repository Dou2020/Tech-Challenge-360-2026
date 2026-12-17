import { describe, expect, it } from 'vitest';
import { aMonto, aMontoOpcional } from '../../../src/nucleo/montos.js';

describe('montos', () => {
  it('formatea los DECIMAL de SQL Server con 2 decimales', () => {
    expect(aMonto(125.5)).toBe('125.50');
    expect(aMonto(0)).toBe('0.00');
    expect(aMonto(9999999999.99)).toBe('9999999999.99');
    expect(aMontoOpcional(null)).toBeNull();
    expect(aMontoOpcional(10)).toBe('10.00');
  });
});
