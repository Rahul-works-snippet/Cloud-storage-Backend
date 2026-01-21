import db from '../lib/db.js';

export interface Activity {
  id: string;
  actor_id: string;
  action: 'upload' | 'rename' | 'delete' | 'restore' | 'move' | 'share' | 'download';
  resource_type: 'file' | 'folder';
  resource_id: string;
  context?: any;
  created_at: string;
}

export class ActivityService {
  async logActivity(
    actorId: string,
    action: Activity['action'],
    resourceType: Activity['resource_type'],
    resourceId: string,
    context?: any
  ): Promise<Activity> {
    return db.one(
      `INSERT INTO activities (actor_id, action, resource_type, resource_id, context)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [actorId, action, resourceType, resourceId, context ? JSON.stringify(context) : null]
    );
  }

  async getActivities(
    resourceType: 'file' | 'folder',
    resourceId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ activities: Activity[]; total: number }> {
    const activities = await db.any(
      `SELECT * FROM activities 
       WHERE resource_type = $1 AND resource_id = $2
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [resourceType, resourceId, limit, offset]
    );

    const result = await db.one(
      `SELECT COUNT(*) as count FROM activities WHERE resource_type = $1 AND resource_id = $2`,
      [resourceType, resourceId]
    );

    return {
      activities,
      total: parseInt(result.count),
    };
  }

  async getUserActivities(
    userId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ activities: Activity[]; total: number }> {
    const activities = await db.any(
      `SELECT * FROM activities 
       WHERE actor_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const result = await db.one(
      `SELECT COUNT(*) as count FROM activities WHERE actor_id = $1`,
      [userId]
    );

    return {
      activities,
      total: parseInt(result.count),
    };
  }
}

export const activityService = new ActivityService();
