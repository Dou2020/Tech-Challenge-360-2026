import type { UsuarioAutenticado } from '../nucleo/usuario.js';

declare module 'express-serve-static-core' {
  interface Request {
    /** Usuario del access token; lo deja `authenticate`. */
    usuario?: UsuarioAutenticado;
    /** Header X-Cart-Token del carrito de invitado, en minúsculas; lo deja `guestCart`. */
    tokenCarrito?: string;
    /** Header Idempotency-Key (UUID v4 en minúsculas); lo deja `idempotencyKey`. */
    claveIdempotencia?: string;
  }
}
