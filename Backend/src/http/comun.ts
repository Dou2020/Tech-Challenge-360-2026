import type { Autenticacion } from './middlewares/authenticate.js';
import type { TransmisorEventos } from './sse/transmitir.js';

/**
 * Piezas HTTP que dependen de puertos y que comparten las features. Las arma la raíz de
 * composición (`src/contenedor.ts`); `authorize`, `validate` y los demás middlewares sin
 * dependencias se importan directamente.
 */
export interface HttpComun extends Autenticacion {
  transmitirEventos: TransmisorEventos;
}
