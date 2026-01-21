import 'dotenv/config.js';
// @ts-ignore
import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'clouddrive.db');
const sqlite = new Database(dbPath);

// Enable foreign keys
sqlite.pragma('foreign_keys = ON');

// Convert PostgreSQL-style placeholders ($1, $2) to SQLite-style (?)
function convertQuery(query: string): string {
  return query.replace(/\$\d+/g, '?');
}

// Wrapper to match pg-promise interface
const db = {
  one: (query: string, params?: any[]) => {
    const convertedQuery = convertQuery(query);
    const stmt = sqlite.prepare(convertedQuery);
    const result = params && params.length > 0 ? stmt.get(...params) : stmt.get();
    if (!result) throw new Error('No row found');
    return result;
  },
  oneOrNone: (query: string, params?: any[]) => {
    const convertedQuery = convertQuery(query);
    const stmt = sqlite.prepare(convertedQuery);
    const result = params && params.length > 0 ? stmt.get(...params) : stmt.get();
    return result || null;
  },
  none: (query: string, params?: any[]) => {
    const convertedQuery = convertQuery(query);
    const stmt = sqlite.prepare(convertedQuery);
    return params && params.length > 0 ? stmt.run(...params) : stmt.run();
  },
  any: (query: string, params?: any[]) => {
    const convertedQuery = convertQuery(query);
    const stmt = sqlite.prepare(convertedQuery);
    const result = params && params.length > 0 ? stmt.all(...params) : stmt.all();
    return result || [];
  },
};

export default db;
