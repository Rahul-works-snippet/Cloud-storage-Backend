import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { folderService } from '../services/folderService.js';
import { activityService } from '../services/activityService.js';
import { AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';

export class FolderController {
  async createFolder(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { name, parentId } = req.body;

      const folder = await folderService.createFolder(req.userId, name, parentId);

      await activityService.logActivity(req.userId, 'upload', 'folder', folder.id, { name });

      res.status(201).json(folder);
      logger.info('Folder created', { folderId: folder.id, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async getFolder(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { id } = req.params;

      const content = await folderService.getFolderContents(id, req.userId);

      res.json(content);
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async getRootFolders(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const content = await folderService.getRootFolders(req.userId);

      res.json(content);
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async updateFolder(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { id } = req.params;
      const { name, parentId } = req.body;

      const folder = await folderService.updateFolder(id, req.userId, { name, parentId });

      if (name) {
        await activityService.logActivity(req.userId, 'rename', 'folder', id, { 
          oldName: folder.name, 
          newName: name 
        });
      }

      if (parentId !== undefined) {
        await activityService.logActivity(req.userId, 'move', 'folder', id, { parentId });
      }

      res.json(folder);
      logger.info('Folder updated', { folderId: id, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async deleteFolder(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { id } = req.params;

      await folderService.deleteFolder(id, req.userId);

      await activityService.logActivity(req.userId, 'delete', 'folder', id);

      res.json({ message: 'Folder deleted' });
      logger.info('Folder deleted', { folderId: id, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async getBreadcrumb(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { id } = req.params;

      const breadcrumb = await folderService.getBreadcrumb(id, req.userId);

      res.json(breadcrumb);
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }
}

export const folderController = new FolderController();
