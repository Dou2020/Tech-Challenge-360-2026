/** Nombres de la tabla Rol. */
export type Rol = 'Cliente' | 'Operador' | 'Administrador';

export const ROLES = ['Cliente', 'Operador', 'Administrador'] as const satisfies readonly Rol[];

/** Usuario del access token; lo deja `authenticate`. */
export interface UsuarioAutenticado {
  idUsuario: number;
  rol: Rol;
  /** Identificador del access token (revocación en logout). */
  jti: string;
  /** Familia de la sesión (refresh token). */
  sid: string;
  /** Emitido (segundos Unix). */
  iat: number;
  /** Expira (segundos Unix). */
  exp: number;
}

/** Usuario completo; es lo que se guarda en la caché shopcart:usuario:{id}. */
export interface Usuario {
  idUsuario: number;
  correo: string;
  nombre: string;
  apellido: string;
  telefono: string | null;
  rol: Rol;
  activo: boolean;
  /** ISO 8601 UTC. */
  fechaCreacion: string;
  /** true si aún no creó su contraseña: espera el enlace del correo (se puede reenviar). */
  contrasenaPendiente: boolean;
}

/** Usuario de la sesión, tal como lo reciben el login, el registro y GET /auth/me. */
export interface UsuarioSesion {
  idUsuario: number;
  nombre: string;
  apellido: string;
  correo: string;
  rol: Rol;
}

export interface AccessTokenEmitido {
  accessToken: string;
  /** Segundos de vida del access token. */
  expiraEn: number;
}
