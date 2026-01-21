import db from '../lib/db.js';
import { AppError } from '../middleware/errorHandler.js';

export interface Folder {
  id: string;
  name: string;
  owner_id: string;
  parent_id?: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export class FolderService {
  async createFolder(
    ownerId: string,
    name: string,
    parentId?: string
  ): Promise<Folder> {
    // Check if parent folder exists and user has access
    if (parentId) {
      const parentFolder = await db.oneOrNone(
        'SELECT id FROM folders WHERE id = $1 AND owner_id = $2 AND is_deleted = false',
        [parentId, ownerId]
      );

      if (!parentFolder) {
        throw new AppError('Parent folder not found', 404, 'PARENT_FOLDER_NOT_FOUND');
      }
    }

    // Check for duplicate name in same parent
    const duplicate = await db.oneOrNone(
      'SELECT id FROM folders WHERE owner_id = $1 AND parent_id IS NOT DISTINCT FROM $2 AND name = $3 AND is_deleted = false',
      [ownerId, parentId || null, name]
    );

    if (duplicate) {
      throw new AppError('Folder with this name already exists', 409, 'FOLDER_EXISTS');
    }

    const folder = await db.one(
      `INSERT INTO folders (name, owner_id, parent_id) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
      [name, ownerId, parentId || null]
    );

    return folder;
  }

  async getFolderById(folderId: string, ownerId: string): Promise<Folder> {
    const folder = await db.oneOrNone(
      'SELECT * FROM folders WHERE id = $1 AND owner_id = $2',
      [folderId, ownerId]
    );

    if (!folder) {
      throw new AppError('Folder not found', 404, 'FOLDER_NOT_FOUND');
    }

    return folder;
  }

  async getFolderContents(folderId: string, ownerId: string) {
    const folder = await this.getFolderById(folderId, ownerId);

    const folders = await db.any(
      `SELECT id, name, owner_id, parent_id, is_deleted, created_at, updated_at 
       FROM folders 
       WHERE parent_id = $1 AND owner_id = $2 AND is_deleted = false 
       ORDER BY name ASC`,
      [folderId, ownerId]
    );

    const files = await db.any(
      `SELECT id, name, mime_type, size_bytes, owner_id, folder_id, checksum, created_at, updated_at 
       FROM files 
       WHERE folder_id = $1 AND owner_id = $2 AND is_deleted = false 
       ORDER BY name ASC`,
      [folderId, ownerId]
    );

    return { folder, folders, files };
  }

  async getRootFolders(ownerId: string) {
    const folders = await db.any(
      `SELECT id, name, owner_id, parent_id, is_deleted, created_at, updated_at 
       FROM folders 
       WHERE parent_id IS NULL AND owner_id = $1 AND is_deleted = false 
       ORDER BY name ASC`,
      [ownerId]
    );

    const files = await db.any(
      `SELECT id, name, mime_type, size_bytes, owner_id, folder_id, checksum, created_at, updated_at 
       FROM files 
       WHERE folder_id IS NULL AND owner_id = $1 AND is_deleted = false 
       ORDER BY name ASC`,
      [ownerId]
    );

    return { folders, files };
  }

  async updateFolder(
    folderId: string,
    ownerId: string,
    updates: { name?: string; parentId?: string | null }
  ): Promise<Folder> {
    const folder = await this.getFolderById(folderId, ownerId);

    if (updates.parentId !== undefined) {
      // Prevent moving to self or child folders
      if (updates.parentId === folderId) {
        throw new AppError('Cannot move folder to itself', 400, 'INVALID_PARENT');
      }

      if (updates.parentId) {
        const parentFolder = await db.oneOrNone(
          'SELECT id FROM folders WHERE id = $1 AND owner_id = $2 AND is_deleted = false',
          [updates.parentId, ownerId]
        );

        if (!parentFolder) {
          throw new AppError('Parent folder not found', 404, 'PARENT_NOT_FOUND');
        }
      }
    }

    if (updates.name) {
      const targetParentId = updates.parentId !== undefined ? updates.parentId : folder.parent_id;
      const duplicate = await db.oneOrNone(
        'SELECT id FROM folders WHERE owner_id = $1 AND parent_id IS NOT DISTINCT FROM $2 AND name = $3 AND id != $4 AND is_deleted = false',
        [ownerId, targetParentId || null, updates.name, folderId]
      );

      if (duplicate) {
        throw new AppError('Folder with this name already exists', 409, 'FOLDER_EXISTS');
      }
    }

    const updatedFolder = await db.one(
      `UPDATE folders 
       SET name = COALESCE($1, name), parent_id = COALESCE($2, parent_id), updated_at = NOW()
       WHERE id = $3 AND owner_id = $4
       RETURNING *`,
      [updates.name || null, updates.parentId !== undefined ? updates.parentId : null, folderId, ownerId]
    );

    return updatedFolder;
  }

  async deleteFolder(folderId: string, ownerId: string): Promise<void> {
    await this.getFolderById(folderId, ownerId);

    // Soft delete folder and all children
    await db.none(
      `UPDATE folders 
       SET is_deleted = true, updated_at = NOW()
       WHERE id = $1 OR parent_id = $2 AND owner_id = $3`,
      [folderId, folderId, ownerId]
    );
  }

  async restoreFolder(folderId: string, ownerId: string): Promise<void> {
    await db.none(
      `UPDATE folders 
       SET is_deleted = false, updated_at = NOW()
       WHERE id = $1 AND owner_id = $2`,
      [folderId, ownerId]
    );
  }

  async getBreadcrumb(folderId: string, ownerId: string): Promise<Folder[]> {
    const breadcrumb = await db.any(
      `WITH RECURSIVE folder_path AS (
        SELECT id, name, parent_id FROM folders WHERE id = $1 AND owner_id = $2
        UNION ALL
        SELECT f.id, f.name, f.parent_id FROM folders f
        INNER JOIN folder_path fp ON f.id = fp.parent_id
        WHERE f.owner_id = $2
      )
      SELECT * FROM folder_path ORDER BY parent_id DESC`,
      [folderId, ownerId]
    );

    return breadcrumb;
  }
}

export const folderService = new FolderService();
