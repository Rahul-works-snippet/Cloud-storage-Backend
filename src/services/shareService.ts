import db from '../lib/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { hashPassword, comparePasswords, generateRandomToken } from '../utils/auth.js';
// @ts-ignore
import { v4 as uuid } from 'uuid';

export interface Share {
  id: string;
  resource_type: 'file' | 'folder';
  resource_id: string;
  grantee_user_id: string;
  role: 'viewer' | 'editor';
  created_by: string;
  created_at: string;
}

export interface LinkShare {
  id: string;
  resource_type: 'file' | 'folder';
  resource_id: string;
  token: string;
  role: 'viewer';
  password_hash?: string;
  expires_at?: string;
  created_by: string;
  created_at: string;
}

export class ShareService {
  async grantShare(
    ownerId: string,
    resourceType: 'file' | 'folder',
    resourceId: string,
    granteeUserId: string,
    role: 'viewer' | 'editor'
  ): Promise<Share> {
    // Verify resource exists and user is owner
    if (resourceType === 'file') {
      const file = await db.oneOrNone('SELECT id FROM files WHERE id = $1 AND owner_id = $2', [
        resourceId,
        ownerId,
      ]);
      if (!file) {
        throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
      }
    } else {
      const folder = await db.oneOrNone(
        'SELECT id FROM folders WHERE id = $1 AND owner_id = $2',
        [resourceId, ownerId]
      );
      if (!folder) {
        throw new AppError('Folder not found', 404, 'FOLDER_NOT_FOUND');
      }
    }

    const share = await db.one(
      `INSERT INTO shares (resource_type, resource_id, grantee_user_id, role, created_by)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (resource_type, resource_id, grantee_user_id) 
       DO UPDATE SET role = $4, created_at = NOW()
       RETURNING *`,
      [resourceType, resourceId, granteeUserId, role, ownerId]
    );

    return share;
  }

  async getShares(resourceType: 'file' | 'folder', resourceId: string): Promise<Share[]> {
    return db.any(
      `SELECT * FROM shares WHERE resource_type = $1 AND resource_id = $2`,
      [resourceType, resourceId]
    );
  }

  async revokeShare(
    ownerId: string,
    resourceType: 'file' | 'folder',
    resourceId: string,
    granteeUserId: string
  ): Promise<void> {
    // Verify ownership
    if (resourceType === 'file') {
      const file = await db.oneOrNone('SELECT id FROM files WHERE id = $1 AND owner_id = $2', [
        resourceId,
        ownerId,
      ]);
      if (!file) {
        throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
      }
    } else {
      const folder = await db.oneOrNone(
        'SELECT id FROM folders WHERE id = $1 AND owner_id = $2',
        [resourceId, ownerId]
      );
      if (!folder) {
        throw new AppError('Folder not found', 404, 'FOLDER_NOT_FOUND');
      }
    }

    await db.none(
      `DELETE FROM shares WHERE resource_type = $1 AND resource_id = $2 AND grantee_user_id = $3`,
      [resourceType, resourceId, granteeUserId]
    );
  }

  async createLinkShare(
    ownerId: string,
    resourceType: 'file' | 'folder',
    resourceId: string,
    expiresAt?: string,
    password?: string
  ): Promise<LinkShare> {
    // Verify resource exists and user is owner
    if (resourceType === 'file') {
      const file = await db.oneOrNone('SELECT id FROM files WHERE id = $1 AND owner_id = $2', [
        resourceId,
        ownerId,
      ]);
      if (!file) {
        throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
      }
    } else {
      const folder = await db.oneOrNone(
        'SELECT id FROM folders WHERE id = $1 AND owner_id = $2',
        [resourceId, ownerId]
      );
      if (!folder) {
        throw new AppError('Folder not found', 404, 'FOLDER_NOT_FOUND');
      }
    }

    const token = generateRandomToken(32);
    const passwordHash = password ? await hashPassword(password) : null;

    const linkShare = await db.one(
      `INSERT INTO link_shares (resource_type, resource_id, token, role, password_hash, expires_at, created_by)
       VALUES ($1, $2, $3, 'viewer', $4, $5, $6)
       RETURNING *`,
      [resourceType, resourceId, token, passwordHash, expiresAt || null, ownerId]
    );

    return linkShare;
  }

  async resolveLinkShare(token: string, password?: string): Promise<LinkShare> {
    const linkShare = await db.oneOrNone(
      'SELECT * FROM link_shares WHERE token = $1',
      [token]
    );

    if (!linkShare) {
      throw new AppError('Link not found', 404, 'LINK_NOT_FOUND');
    }

    // Check expiry
    if (linkShare.expires_at && new Date(linkShare.expires_at) < new Date()) {
      throw new AppError('Link has expired', 410, 'LINK_EXPIRED');
    }

    // Check password
    if (linkShare.password_hash) {
      if (!password) {
        throw new AppError('Password required', 403, 'PASSWORD_REQUIRED');
      }

      const isPasswordValid = await comparePasswords(password, linkShare.password_hash);
      if (!isPasswordValid) {
        throw new AppError('Invalid password', 403, 'INVALID_PASSWORD');
      }
    }

    return linkShare;
  }

  async deleteLinkShare(ownerId: string, linkShareId: string): Promise<void> {
    const linkShare = await db.oneOrNone(
      'SELECT * FROM link_shares WHERE id = $1',
      [linkShareId]
    );

    if (!linkShare || linkShare.created_by !== ownerId) {
      throw new AppError('Link not found', 404, 'LINK_NOT_FOUND');
    }

    await db.none('DELETE FROM link_shares WHERE id = $1', [linkShareId]);
  }

  async checkAccess(
    userId: string,
    resourceType: 'file' | 'folder',
    resourceId: string
  ): Promise<'owner' | 'viewer' | 'editor' | null> {
    // Check ownership
    if (resourceType === 'file') {
      const file = await db.oneOrNone('SELECT owner_id FROM files WHERE id = $1', [resourceId]);
      if (file && file.owner_id === userId) return 'owner';
    } else {
      const folder = await db.oneOrNone('SELECT owner_id FROM folders WHERE id = $1', [
        resourceId,
      ]);
      if (folder && folder.owner_id === userId) return 'owner';
    }

    // Check share
    const share = await db.oneOrNone(
      'SELECT role FROM shares WHERE resource_type = $1 AND resource_id = $2 AND grantee_user_id = $3',
      [resourceType, resourceId, userId]
    );

    if (share) {
      return share.role as 'viewer' | 'editor';
    }

    return null;
  }
}

export const shareService = new ShareService();
