import { describe, expect, it, vi } from 'vitest';
import { listarEstadosSp } from '../../../../../src/features/pedidos/listar-estados/listarEstados.sp.js';
import { executeSp } from '../../../../../src/infraestructura/sqlserver/executeSp.js';

vi.mock('../../../../../src/infraestructura/sqlserver/executeSp.js', () => ({
  executeSp: vi.fn(),
}));

describe('listarEstadosSp', () => {
  it('listarEstados convierte estados y transiciones, con la marca de permitida para el solicitante', async () => {
    // Arrange
    vi.mocked(executeSp).mockResolvedValue({
      filas: [],
      resultSets: [
        [{ IDEstadoPedido: 1, Codigo: 'PAGADO', Nombre: 'Pagado', EsFinal: false }],
        [
          {
            CodigoOrigen: 'PAGADO',
            CodigoDestino: 'CANCELADO',
            Rol: 'Cliente',
            PermitidaParaSolicitante: true,
            Via: 'CANCELAR',
          },
        ],
      ],
      returnValue: 0,
    });

    // Act
    const r = await listarEstadosSp.listarEstados(6);

    // Assert
    expect(vi.mocked(executeSp).mock.calls[0]![0]).toBe('SP_Pedidos_ListarTransiciones');
    expect(vi.mocked(executeSp).mock.calls[0]![1]).toEqual([
      expect.objectContaining({ nombre: 'IDUsuarioSolicitante', valor: 6 }),
    ]);
    expect(r.estados).toEqual([{ codigo: 'PAGADO', nombre: 'Pagado', esFinal: false }]);
    expect(r.transiciones[0]).toEqual({
      origen: 'PAGADO',
      destino: 'CANCELADO',
      rol: 'Cliente',
      permitida: true,
      via: 'CANCELAR',
    });
  });
});
