import type { RequestHandler } from 'express';
import { AppError } from '../../nucleo/errores/AppError.js';
import type { RevocacionSesiones } from '../../nucleo/puertos/revocacion.js';
import type { VerificadorTokens } from '../../nucleo/puertos/tokens.js';
import type { UsuarioAutenticado } from '../../nucleo/usuario.js';

export interface DependenciasAutenticacion {
  tokens: VerificadorTokens;
  revocacion: Pick<RevocacionSesiones, 'estaRevocado'>;
}

export interface Autenticacion {
  /**
   * Exige un access token válido en `Authorization: Bearer <token>` y deja `req.usuario`.
   *  - Sin token, firma inválida o token ajeno → 401 NO_AUTENTICADO.
   *  - Vencido → 401 TOKEN_EXPIRADO (el frontend renueva y reintenta).
   *  - Revocado (logout, sesión terminada, usuario revocado) → 401 NO_AUTENTICADO.
   *  - La revocación no responde → 503 SERVICIO_NO_DISPONIBLE: fail-closed, no se deja pasar un
   *    token cuya revocación no se pudo comprobar.
   */
  authenticate: RequestHandler;
  /**
   * Para rutas Invitado/Cliente (carrito): sin header Authorization sigue como invitado,
   * sin `req.usuario`. Si el header viene, se valida igual que en `authenticate`
   * (401 NO_AUTENTICADO / TOKEN_EXPIRADO, 503 si la revocación no responde): un token inválido
   * nunca degrada en silencio a invitado.
   */
  authenticateOpcional: RequestHandler;
}

/** Middlewares de autenticación; los arma la raíz de composición con sus puertos. */
export function crearAutenticacion({
  tokens,
  revocacion,
}: DependenciasAutenticacion): Autenticacion {
  /** Verifica el header Authorization y devuelve el usuario del token. */
  async function usuarioDelHeader(header: string | undefined): Promise<UsuarioAutenticado> {
    const token = tokens.extraerBearer(header);
    if (!token) throw new AppError('NO_AUTENTICADO', 'Falta el token de acceso.');

    const claims = tokens.verificarAccess(token);
    if (await revocacion.estaRevocado(claims)) {
      throw new AppError('NO_AUTENTICADO', 'La sesión fue cerrada o revocada.');
    }

    return {
      idUsuario: claims.idUsuario,
      rol: claims.rol,
      jti: claims.jti,
      sid: claims.sid,
      iat: claims.iat,
      exp: claims.exp,
    };
  }

  return {
    authenticate: async (req, _res, next) => {
      req.usuario = await usuarioDelHeader(req.headers.authorization);
      next();
    },
    authenticateOpcional: async (req, _res, next) => {
      const header = req.headers.authorization;
      if (header === undefined || header.trim() === '') {
        next();
        return;
      }
      req.usuario = await usuarioDelHeader(header);
      next();
    },
  };
}
