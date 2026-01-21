import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt.js';
import logger from '../utils/logger.js';

export interface AuthRequest extends Request {
  userId?: string;
  email?: string;
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  try {
    const token = req.cookies.accessToken || req.headers.authorization?.split(' ')[1];

    if (!token) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'No token provided' } });
      return;
    }

    const decoded = verifyAccessToken(token);
    req.userId = decoded.userId;
    req.email = decoded.email;

    next();
  } catch (error) {
    logger.warn('Auth middleware error', { error });
    res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid token' } });
  }
}

export function optionalAuthMiddleware(req: AuthRequest, _res: Response, next: NextFunction): void {
  try {
    const token = req.cookies.accessToken || req.headers.authorization?.split(' ')[1];

    if (token) {
      const decoded = verifyAccessToken(token);
      req.userId = decoded.userId;
      req.email = decoded.email;
    }

    next();
  } catch {
    next();
  }
}
