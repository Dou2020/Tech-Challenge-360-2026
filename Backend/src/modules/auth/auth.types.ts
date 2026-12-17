import type { AccessTokenEmitido, UsuarioSesion } from '../../nucleo/usuario.js';

/** Fila de SP_Auth_RegistrarCliente y SP_Usuarios_ObtenerPorId. */
export interface FilaUsuario {
  IDUsuario: number;
  Correo: string;
  Nombre: string;
  Apellido: string;
  Telefono: string | null;
  Rol: string;
  Activo: boolean;
  FechaCreacion: Date;
  /** true si aún no creó su contraseña (HashContrasena NULL). */
  ContrasenaPendiente: boolean;
}

/** Fila de SP_Auth_RegistrarCliente: la cuenta recién creada siempre está pendiente. */
export type FilaUsuarioRegistrado = Omit<FilaUsuario, 'ContrasenaPendiente'>;

/** Fila de SP_Auth_ObtenerUsuarioPorCorreo (incluye el hash y a los inactivos). */
export interface FilaCredenciales {
  IDUsuario: number;
  Correo: string;
  /** NULL mientras la contraseña está pendiente: no se puede iniciar sesión. */
  HashContrasena: string | null;
  Nombre: string;
  Apellido: string;
  Rol: string;
  Activo: boolean;
  ContrasenaPendiente: boolean;
}

export interface DatosRegistro {
  correo: string;
  nombre: string;
  apellido: string;
  telefono: string | null;
}

/** Resultado del login; el controlador pone refreshToken en la cookie. */
export interface ResultadoSesion extends AccessTokenEmitido {
  usuario: UsuarioSesion;
  refreshToken: string;
}

/** Resultado del refresh; el controlador pone refreshToken en la cookie. */
export interface ResultadoRefresh extends AccessTokenEmitido {
  refreshToken: string;
}
