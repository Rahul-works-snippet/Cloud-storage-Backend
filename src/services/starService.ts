import db from '../lib/db.js';

export interface Star {
  user_id: string;
  resource_type: 'file' | 'folder';
  resource_id: string;
  created_at: string;
}

export class StarService {
  async addStar(
    userId: string,
    resourceType: 'file' | 'folder',
    resourceId: string
  ): Promise<Star> {
    const star = await db.one(
      `INSERT INTO stars (user_id, resource_type, resource_id)
       VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING
       RETURNING *`,
      [userId, resourceType, resourceId]
    );

    if (!star) {
      // Already exists
      return db.one(
        `SELECT * FROM stars WHERE user_id = $1 AND resource_type = $2 AND resource_id = $3`,
        [userId, resourceType, resourceId]
      );
    }

    return star;
  }

  async removeStar(
    userId: string,
    resourceType: 'file' | 'folder',
    resourceId: string
  ): Promise<void> {
    await db.none(
      `DELETE FROM stars WHERE user_id = $1 AND resource_type = $2 AND resource_id = $3`,
      [userId, resourceType, resourceId]
    );
  }

  async getStars(userId: string): Promise<Star[]> {
    return db.any(
      `SELECT * FROM stars WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    );
  }

  async isStar(userId: string, resourceType: 'file' | 'folder', resourceId: string): Promise<boolean> {
    const star = await db.oneOrNone(
      `SELECT id FROM stars WHERE user_id = $1 AND resource_type = $2 AND resource_id = $3`,
      [userId, resourceType, resourceId]
    );

    return !!star;
  }
}

export const starService = new StarService();
