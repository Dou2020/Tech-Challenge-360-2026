import type { FiltroEvento } from '../../../nucleo/eventos.js';
import type { UsuarioAutenticado } from '../../../nucleo/usuario.js';

/**
 * Qué eventos del stream de pedidos recibe el usuario: el Cliente, solo los de sus pedidos
 * (igual que en las lecturas, uno ajeno no existe para él); el personal, todos.
 */
export function crearStreamPedidos() {
  return (usuario: UsuarioAutenticado): FiltroEvento => {
    if (usuario.rol === 'Cliente') return (evento) => evento.idUsuario === usuario.idUsuario;
    return () => true;
  };
}

export type StreamPedidos = ReturnType<typeof crearStreamPedidos>;
