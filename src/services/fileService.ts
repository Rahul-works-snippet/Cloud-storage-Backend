import db from '../lib/db.js';
import { AppError } from '../middleware/errorHandler.js';
// @ts-ignore
import { v4 as uuid } from 'uuid';

export interface File {
  id: string;
  name: string;
  mime_type: string;
  size_bytes: bigint;
  storage_key: string;
  owner_id: string;
  folder_id?: string;
  version_id?: string;
  checksum?: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface FileVersion {
  id: string;
  file_id: string;
  version_number: number;
  storage_key: string;
  size_bytes: bigint;
  checksum?: string;
  created_at: string;
}

export class FileService {
  async initiateUpload(
    ownerId: string,
    name: string,
    mimeType: string,
    sizeBytes: number,
    folderId?: string
  ): Promise<{ fileId: string; storageKey: string }> {
    // Validate folder exists if provided
    if (folderId) {
      const folder = await db.oneOrNone(
        'SELECT id FROM folders WHERE id = $1 AND owner_id = $2 AND is_deleted = false',
        [folderId, ownerId]
      );

      if (!folder) {
        throw new AppError('Folder not found', 404, 'FOLDER_NOT_FOUND');
      }
    }

    const fileId = uuid();
    const ext = name.split('.').pop() || '';
    const slug = name.replace(/\.[^/.]+$/, '').substring(0, 50);
    const storageKey = `${ownerId}/files/${fileId}-${slug}.${ext}`;

    const file = await db.one(
      `INSERT INTO files (id, name, mime_type, size_bytes, storage_key, owner_id, folder_id, is_deleted)
       VALUES ($1, $2, $3, $4, $5, $6, $7, false)
       RETURNING id, storage_key`,
      [fileId, name, mimeType, sizeBytes, storageKey, ownerId, folderId || null]
    );

    return {
      fileId: file.id,
      storageKey: file.storage_key,
    };
  }

  async completeUpload(
    fileId: string,
    ownerId: string,
    checksum?: string
  ): Promise<File> {
    const file = await db.oneOrNone(
      'SELECT * FROM files WHERE id = $1 AND owner_id = $2',
      [fileId, ownerId]
    );

    if (!file) {
      throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
    }

    // Create file version
    const version = await db.one(
      `INSERT INTO file_versions (file_id, version_number, storage_key, size_bytes, checksum)
       VALUES ($1, 1, $2, $3, $4)
       RETURNING id`,
      [fileId, file.storage_key, file.size_bytes, checksum]
    );

    // Update file with version pointer
    const updatedFile = await db.one(
      `UPDATE files 
       SET version_id = $1, checksum = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [version.id, checksum, fileId]
    );

    return updatedFile;
  }

  async getFileById(fileId: string, userId: string): Promise<File> {
    const file = await db.oneOrNone(
      'SELECT * FROM files WHERE id = $1 AND owner_id = $2',
      [fileId, userId]
    );

    if (!file) {
      throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
    }

    return file;
  }

  async updateFile(
    fileId: string,
    userId: string,
    updates: { name?: string; folderId?: string | null }
  ): Promise<File> {
    await this.getFileById(fileId, userId);

    if (updates.folderId !== undefined && updates.folderId) {
      const folder = await db.oneOrNone(
        'SELECT id FROM folders WHERE id = $1 AND owner_id = $2 AND is_deleted = false',
        [updates.folderId, userId]
      );

      if (!folder) {
        throw new AppError('Folder not found', 404, 'FOLDER_NOT_FOUND');
      }
    }

    const updatedFile = await db.one(
      `UPDATE files 
       SET name = COALESCE($1, name), 
           folder_id = COALESCE($2, folder_id), 
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [updates.name || null, updates.folderId !== undefined ? updates.folderId : null, fileId]
    );

    return updatedFile;
  }

  async deleteFile(fileId: string, userId: string): Promise<void> {
    await db.none(
      'UPDATE files SET is_deleted = true, updated_at = NOW() WHERE id = $1 AND owner_id = $2',
      [fileId, userId]
    );
  }

  async restoreFile(fileId: string, userId: string): Promise<void> {
    await db.none(
      'UPDATE files SET is_deleted = false, updated_at = NOW() WHERE id = $1 AND owner_id = $2',
      [fileId, userId]
    );
  }

  async getFileVersions(fileId: string, userId: string): Promise<FileVersion[]> {
    // Verify ownership
    await this.getFileById(fileId, userId);

    return db.any(
      `SELECT * FROM file_versions WHERE file_id = $1 ORDER BY version_number DESC`,
      [fileId]
    );
  }

  async getTrash(userId: string, limit: number = 20, offset: number = 0) {
    const files = await db.any(
      `SELECT id, name, mime_type, size_bytes, owner_id, folder_id, created_at, updated_at
       FROM files WHERE owner_id = $1 AND is_deleted = true
       ORDER BY updated_at DESC LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const folders = await db.any(
      `SELECT id, name, owner_id, parent_id, created_at, updated_at
       FROM folders WHERE owner_id = $1 AND is_deleted = true
       ORDER BY updated_at DESC LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const totalFiles = await db.one(
      'SELECT COUNT(*) as count FROM files WHERE owner_id = $1 AND is_deleted = true',
      [userId]
    );

    const totalFolders = await db.one(
      'SELECT COUNT(*) as count FROM folders WHERE owner_id = $1 AND is_deleted = true',
      [userId]
    );

    return {
      files,
      folders,
      total: parseInt(totalFiles.count) + parseInt(totalFolders.count),
    };
  }
}

export const fileService = new FileService();
