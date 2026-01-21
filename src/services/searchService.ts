import db from '../lib/db.js';

export interface SearchResult {
  id: string;
  name: string;
  type: 'file' | 'folder';
  owner_id: string;
  folder_id?: string;
  mime_type?: string;
  size_bytes?: number;
  created_at: string;
  updated_at: string;
}

export class SearchService {
  async search(
    userId: string,
    query?: string,
    resourceType?: 'file' | 'folder',
    limit: number = 20,
    offset: number = 0
  ): Promise<{ results: SearchResult[]; total: number }> {
    const conditions: string[] = ['owner_id = $1', 'is_deleted = false'];
    const params: any[] = [userId];
    let paramCount = 2;

    if (query) {
      conditions.push(`name ILIKE $${paramCount}`);
      params.push(`%${query}%`);
      paramCount++;
    }

    // Build file query
    let fileResults: SearchResult[] = [];
    let fileTotal = 0;

    if (!resourceType || resourceType === 'file') {
      const fileConditions = [...conditions];
      const fileParams = [...params];
      const whereClause = fileConditions.join(' AND ');

      fileResults = await db.any(
        `SELECT id, name, 'file'::text as type, owner_id, folder_id, mime_type, size_bytes, created_at, updated_at
         FROM files WHERE ${whereClause}
         ORDER BY updated_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`,
        [...fileParams, limit, offset]
      );

      const fileCountResult = await db.one(
        `SELECT COUNT(*) as count FROM files WHERE ${whereClause}`,
        fileParams
      );
      fileTotal = parseInt(fileCountResult.count);
    }

    // Build folder query
    let folderResults: SearchResult[] = [];
    let folderTotal = 0;

    if (!resourceType || resourceType === 'folder') {
      const folderConditions = [...conditions];
      const folderParams = [...params];
      const whereClause = folderConditions.join(' AND ');

      folderResults = await db.any(
        `SELECT id, name, 'folder'::text as type, owner_id, parent_id as folder_id, NULL as mime_type, NULL as size_bytes, created_at, updated_at
         FROM folders WHERE ${whereClause}
         ORDER BY updated_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`,
        [...folderParams, limit, offset]
      );

      const folderCountResult = await db.one(
        `SELECT COUNT(*) as count FROM folders WHERE ${whereClause}`,
        folderParams
      );
      folderTotal = parseInt(folderCountResult.count);
    }

    const results = [...fileResults, ...folderResults].sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );

    return {
      results: results.slice(0, limit),
      total: fileTotal + folderTotal,
    };
  }

  async getRecent(userId: string, limit: number = 10): Promise<SearchResult[]> {
    const results = await db.any(
      `(SELECT id, name, 'file'::text as type, owner_id, folder_id, mime_type, size_bytes, created_at, updated_at
        FROM files WHERE owner_id = $1 AND is_deleted = false
        ORDER BY created_at DESC LIMIT $2)
       UNION ALL
       (SELECT id, name, 'folder'::text as type, owner_id, parent_id as folder_id, NULL as mime_type, NULL as size_bytes, created_at, updated_at
        FROM folders WHERE owner_id = $1 AND is_deleted = false
        ORDER BY created_at DESC LIMIT $2)
       ORDER BY created_at DESC LIMIT $2`,
      [userId, limit]
    );

    return results;
  }
}

export const searchService = new SearchService();
