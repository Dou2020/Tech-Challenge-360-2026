import { crearHttp, crearPuertos } from '../contenedor.js';

/*
 * Transición a features/ (Vertical Slice + Clean Architecture): los módulos que todavía no se
 * migraron toman de aquí los middlewares que ahora arma la raíz de composición. Se borra junto
 * con src/modules/ cuando se migre el último módulo.
 */
export const { authenticate, authenticateOpcional, transmitirEventos } = crearHttp(crearPuertos());
