import type { UsuarioAutenticado } from '../usuario.js';

/**
 * Revocación inmediata del acceso (sesiones y access tokens). Fail-closed: si no se puede
 * comprobar o escribir, lanza 503 SERVICIO_NO_DISPONIBLE en lugar de dejar pasar.
 */
export interface RevocacionSesiones {
  /** true si el access token fue revocado o su sesión ya terminó. */
  estaRevocado(usuario: UsuarioAutenticado): Promise<boolean>;
  /** Revoca un access token hasta que venza (logout). */
  revocarAccessToken(jti: string, expiraSeg: number): Promise<void>;
  /**
   * Corta el acceso del usuario: sus sesiones y sus access tokens vigentes. Con `exceptoSid`
   * conserva esa sesión (cambio de contraseña). Llamar después de que el SP confirmó.
   */
  revocarAccesoDelUsuario(idUsuario: number, exceptoSid?: string): Promise<void>;
  /** Lanza 503 si la revocación no está disponible; para comprobarlo antes de escribir. */
  exigirDisponible(): void;
}
