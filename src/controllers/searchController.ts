import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { searchService } from '../services/searchService.js';
import { starService } from '../services/starService.js';
import { AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';

export class SearchController {
  async search(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { q, type, limit = 20, offset = 0 } = req.query;

      const results = await searchService.search(
        req.userId,
        q as string,
        type as 'file' | 'folder',
        parseInt(limit as string),
        parseInt(offset as string)
      );

      res.json(results);
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async getRecent(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { limit = 10 } = req.query;

      const results = await searchService.getRecent(req.userId, parseInt(limit as string));

      res.json(results);
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async addStar(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { resourceType, resourceId } = req.body;

      const star = await starService.addStar(req.userId, resourceType, resourceId);

      res.status(201).json(star);
      logger.info('Star added', { userId: req.userId, resourceId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async removeStar(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { resourceType, resourceId } = req.body;

      await starService.removeStar(req.userId, resourceType, resourceId);

      res.json({ message: 'Star removed' });
      logger.info('Star removed', { userId: req.userId, resourceId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async getStars(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const stars = await starService.getStars(req.userId);

      res.json(stars);
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }
}

export const searchController = new SearchController();
