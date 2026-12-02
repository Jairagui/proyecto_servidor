import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { HttpError } from '../utils/httpError';
import { User, type Role } from '../models/user.model';

interface TokenPayload { id: string; role: Role }

// 401 si no hay token o esta mal, 403 si no tiene permiso
// el usuario y su rol los sacamos de la bd y no del token
// asi si le quitan el admin o borra su cuenta, su token ya no sirve para eso
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw HttpError.unauthorized('Falta el token de autenticación');

  let payload: TokenPayload;
  try {
    payload = jwt.verify(header.slice(7), env.JWT_SECRET) as TokenPayload;
  } catch {
    throw HttpError.unauthorized('Token inválido o expirado');
  }

  const user = await User.findById(payload.id);
  if (!user) throw HttpError.unauthorized('El usuario del token ya no existe');

  req.user = { id: String(user._id), role: user.role as Role };
  next();
}

export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw HttpError.unauthorized('Falta el token de autenticación');
    if (!roles.includes(req.user.role)) throw HttpError.forbidden();
    next();
  };
}