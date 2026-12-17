import type { UsuarioAutenticado } from '../usuario.js';

/** Lee y verifica el access token de una petición. */
export interface VerificadorTokens {
  /** Token del header `Authorization: Bearer <token>`, o undefined. */
  extraerBearer(header: string | undefined): string | undefined;
  /** Verifica firma, emisor, audiencia y vigencia. Lanza 401 TOKEN_EXPIRADO o NO_AUTENTICADO. */
  verificarAccess(token: string): UsuarioAutenticado;
}
