import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { fileService } from '../services/fileService.js';
import { storageService } from '../services/storageService.js';
import { activityService } from '../services/activityService.js';
import { AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';

export class FileController {
  async initiateUpload(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { name, mimeType, sizeBytes, folderId } = req.body;

      const { fileId, storageKey } = await fileService.initiateUpload(
        req.userId,
        name,
        mimeType,
        sizeBytes,
        folderId
      );

      // Generate presigned URL for upload
      const uploadUrl = await storageService.getSignedUploadUrl(storageKey, 3600);

      res.status(201).json({
        fileId,
        storageKey,
        uploadUrl,
        uploadMethod: 'PUT',
      });

      logger.info('Upload initiated', { fileId, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async completeUpload(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { fileId, checksum } = req.body;

      const file = await fileService.completeUpload(fileId, req.userId, checksum);

      await activityService.logActivity(req.userId, 'upload', 'file', fileId, { name: file.name });

      res.json(file);
      logger.info('Upload completed', { fileId, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async getFile(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { id } = req.params;

      const file = await fileService.getFileById(id, req.userId);

      const signedUrl = await storageService.getSignedDownloadUrl(file.storage_key, 3600);

      await activityService.logActivity(req.userId, 'download', 'file', id);

      res.json({ ...file, signedUrl });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async updateFile(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { id } = req.params;
      const { name, folderId } = req.body;

      const file = await fileService.updateFile(id, req.userId, { name, folderId });

      if (name) {
        await activityService.logActivity(req.userId, 'rename', 'file', id, { newName: name });
      }

      if (folderId !== undefined) {
        await activityService.logActivity(req.userId, 'move', 'file', id, { folderId });
      }

      res.json(file);
      logger.info('File updated', { fileId: id, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async deleteFile(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { id } = req.params;

      await fileService.deleteFile(id, req.userId);

      await activityService.logActivity(req.userId, 'delete', 'file', id);

      res.json({ message: 'File deleted' });
      logger.info('File deleted', { fileId: id, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async getFileVersions(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { id } = req.params;

      const versions = await fileService.getFileVersions(id, req.userId);

      res.json(versions);
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async getTrash(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { limit = 20, offset = 0 } = req.query;

      const trash = await fileService.getTrash(req.userId, parseInt(limit as string), parseInt(offset as string));

      res.json(trash);
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }

  async restoreFile(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
      }

      const { id } = req.params;

      await fileService.restoreFile(id, req.userId);

      await activityService.logActivity(req.userId, 'restore', 'file', id);

      res.json({ message: 'File restored' });
      logger.info('File restored', { fileId: id, userId: req.userId });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
      } else {
        throw error;
      }
    }
  }
}

export const fileController = new FileController();
