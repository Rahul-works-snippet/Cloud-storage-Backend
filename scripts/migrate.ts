import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

async function runMigrations(): Promise<void> {
  try {
    const migrationsDir = path.join(process.cwd(), 'migrations');
    const dbPath = path.join(process.cwd(), 'clouddrive.db');
    
    console.log('Creating database at:', dbPath);
    const sqlite = new Database(dbPath);
    sqlite.pragma('foreign_keys = ON');
    console.log('Database opened successfully');
    
    const files = fs.readdirSync(migrationsDir).sort();
    console.log('Found files:', files);

    console.log('Starting database migrations', { migrationsDir, dbPath });

    for (const file of files) {
      if (!file.endsWith('_sqlite.sql')) {
        console.log('Skipping file (not SQLite migration):', file);
        continue;
      }

      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf-8');

      console.log(`Running migration: ${file}`);

      try {
        sqlite.exec(sql);
        console.log(`✓ Migration completed: ${file}`);
      } catch (error: any) {
        console.error(`✗ Migration failed: ${file}`, error.message);
        throw error;
      }
    }

    sqlite.close();
    console.log('All migrations completed successfully');
  } catch (error: any) {
    console.error('Migration runner error', error.message);
    process.exit(1);
  }
}

runMigrations();
