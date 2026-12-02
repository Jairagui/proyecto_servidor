import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { HttpError } from '../utils/httpError';
import { User, type Role } from '../models/user.model';

interface TokenPayload { id: string; role: Role }

// 401 si no hay token o esta mal, 403 si no tiene permiso
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw HttpError.unauthorized('Falta el token de autenticación');

  let payload: TokenPayload;
  try {
    payload = jwt.verify(header.slice(7), env.JWT_SECRET) as TokenPayload;
  } catch {
    throw HttpError.unauthorized('Token inválido o expirado');
  }

  req.user = { id: payload.id, role: payload.role };
  next();
}

// el rol lo checamos en la bd y no en el token
// asi si le quitan el admin a alguien ya no puede aunque su token siga
export function authorize(...roles: Role[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw HttpError.unauthorized('Falta el token de autenticación');

    const user = await User.findById(req.user.id);
    if (!user) throw HttpError.unauthorized('El usuario del token ya no existe');

    const rolActual = user.role as Role;
    if (!roles.includes(rolActual)) throw HttpError.forbidden();

    req.user.role = rolActual;
    next();
  };
}