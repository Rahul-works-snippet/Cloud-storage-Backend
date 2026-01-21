import { Response } from 'express';
import { createHash } from 'crypto';
import { AuthRequest } from '../middleware/auth.js';
import { userService } from '../services/userService.js';
import { generateAccessToken, generateRefreshToken } from '../utils/jwt.js';
import { AppError } from '../middleware/errorHandler.js';
import db from '../lib/db.js';
import logger from '../utils/logger.js';

export class AuthController {
  async register(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { email, password, name } = req.body;

      const user = await userService.createUser({ email, password, name });

      const accessToken = generateAccessToken({
        userId: user.id,
        email: user.email,
      });

      const refreshToken = generateRefreshToken(user.id);

      // Store refresh token hash in DB
      const tokenHash = createHash('sha256').update(refreshToken).digest('hex');
      await db.none(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, datetime('now', '+7 days'))`,
        [user.id, tokenHash]
      );

      res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 15 * 60 * 1000, // 15 minutes
      });

      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      res.status(201).json({ user });
      logger.info('User registered', { userId: user.id, email: user.email });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async login(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      const user = await userService.verifyPassword(email, password);

      const accessToken = generateAccessToken({
        userId: user.id,
        email: user.email,
      });

      const refreshToken = generateRefreshToken(user.id);

      // Store refresh token hash
      const tokenHash = createHash('sha256').update(refreshToken).digest('hex');
      await db.none(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
        [user.id, tokenHash]
      );

      res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 15 * 60 * 1000,
      });

      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.json({ user });
      logger.info('User logged in', { userId: user.id });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async logout(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (req.userId) {
        // Invalidate refresh tokens
        await db.none('DELETE FROM refresh_tokens WHERE user_id = $1', [req.userId]);
      }

      res.clearCookie('accessToken');
      res.clearCookie('refreshToken');
      res.json({ message: 'Logged out successfully' });
      logger.info('User logged out', { userId: req.userId });
    } catch (error) {
      throw error;
    }
  }

  async getMe(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const user = await userService.getUserById(req.userId);

      if (!user) {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
      }

      res.json({ user });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async refreshToken(req: AuthRequest, res: Response): Promise<void> {
    try {
      const refreshToken = req.cookies.refreshToken;

      if (!refreshToken) {
        throw new AppError('No refresh token', 401, 'NO_REFRESH_TOKEN');
      }

      const tokenHash = createHash('sha256').update(refreshToken).digest('hex');
      const storedToken = await db.oneOrNone(
        'SELECT user_id FROM refresh_tokens WHERE token_hash = $1 AND expires_at > NOW()',
        [tokenHash]
      );

      if (!storedToken) {
        throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
      }

      const user = await userService.getUserById(storedToken.user_id);

      if (!user) {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
      }

      const accessToken = generateAccessToken({
        userId: user.id,
        email: user.email,
      });

      res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 15 * 60 * 1000,
      });

      res.json({ user });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }
}

export const authController = new AuthController();
