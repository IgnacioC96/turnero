import jwt from 'jsonwebtoken';
import { httpError } from '../utils/http.js';

export function requireAuth(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) return next(httpError(401, 'Token requerido'));

  try {
    req.admin = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(httpError(401, 'Token inválido o vencido'));
  }
}