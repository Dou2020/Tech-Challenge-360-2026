import type { Request, Response } from 'express';

/** Valores ya validados por `validate` (con coerciones y defaults). */
export function validado<T>(res: Response): T {
  return res.locals.validado as T;
}

/** Solicitante: siempre del JWT (nunca de la URL ni del body). Requiere `authenticate`. */
export function idSolicitante(req: Request): number {
  return req.usuario!.idUsuario;
}
