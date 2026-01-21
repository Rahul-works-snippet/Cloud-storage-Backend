import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { shareService } from '../services/shareService.js';
import { activityService } from '../services/activityService.js';
import { AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';

export class ShareController {
  async grantShare(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { resourceType, resourceId, granteeUserId, role } = req.body;

      const share = await shareService.grantShare(
        req.userId,
        resourceType,
        resourceId,
        granteeUserId,
        role
      );

      await activityService.logActivity(req.userId, 'share', resourceType, resourceId, {
        granteeUserId,
        role,
      });

      res.status(201).json(share);
      logger.info('Share granted', { shareId: share.id, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async getShares(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { resourceType, resourceId } = req.params;

      // Verify ownership
      const access = await shareService.checkAccess(req.userId, resourceType as any, resourceId);
      if (access !== 'owner') {
        throw new AppError('Forbidden', 403, 'FORBIDDEN');
      }

      const shares = await shareService.getShares(resourceType as any, resourceId);

      res.json(shares);
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async revokeShare(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { shareId } = req.params;

      // Get share to verify ownership
      const share = await (await import('../lib/db.js').then(m => m.default)).oneOrNone(
        'SELECT * FROM shares WHERE id = $1',
        [shareId]
      );

      if (!share) {
        throw new AppError('Share not found', 404, 'SHARE_NOT_FOUND');
      }

      if (share.created_by !== req.userId) {
        throw new AppError('Forbidden', 403, 'FORBIDDEN');
      }

      await shareService.revokeShare(
        req.userId,
        share.resource_type,
        share.resource_id,
        share.grantee_user_id
      );

      res.json({ message: 'Share revoked' });
      logger.info('Share revoked', { shareId, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async createLinkShare(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { resourceType, resourceId, expiresAt, password } = req.body;

      const linkShare = await shareService.createLinkShare(
        req.userId,
        resourceType,
        resourceId,
        expiresAt,
        password
      );

      await activityService.logActivity(req.userId, 'share', resourceType, resourceId, {
        type: 'public_link',
        token: linkShare.token.substring(0, 8) + '...',
      });

      res.status(201).json(linkShare);
      logger.info('Link share created', { linkShareId: linkShare.id, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async resolveLinkShare(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { token } = req.params;
      const { password } = req.query;

      const linkShare = await shareService.resolveLinkShare(token, password as string);

      res.json(linkShare);
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async deleteLinkShare(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { linkShareId } = req.params;

      await shareService.deleteLinkShare(req.userId, linkShareId);

      res.json({ message: 'Link share deleted' });
      logger.info('Link share deleted', { linkShareId, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }
}

export const shareController = new ShareController();
