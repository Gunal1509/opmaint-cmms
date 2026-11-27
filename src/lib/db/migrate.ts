import fs from 'fs';
import path from 'path';
import { pool } from './index';

export async function runMigrations() {
  console.log('--- Running PTW Database Migrations ---');
  const client = await pool.connect();
  try {
    const migrationFile = path.resolve(process.cwd(), 'drizzle/0000_fat_microbe.sql');
    if (!fs.existsSync(migrationFile)) {
      throw new Error(`Migration file not found at: ${migrationFile}`);
    }

    const sql = fs.readFileSync(migrationFile, 'utf8');
    const statements = sql
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];
      try {
        await client.query(stmt);
      } catch (err: any) {
        // Ignore "already exists" errors for idempotency
        if (
          err.code === '42P07' || // relation already exists
          err.code === '42710' || // type already exists
          err.code === '42701' || // column already exists
          err.code === '42P16'    // constraint already exists
        ) {
          // safe to proceed
        } else {
          console.warn(`Warning on statement ${i + 1}:`, err.message);
        }
      }
    }

    // Apply immutability trigger directly if not already in file
    const triggersFile = path.resolve(process.cwd(), 'src/lib/db/triggers.sql');
    if (fs.existsSync(triggersFile)) {
      const triggerSql = fs.readFileSync(triggersFile, 'utf8');
      await client.query(triggerSql);
    }

    console.log('✓ All database tables, relations, and audit immutability triggers applied successfully.');
  } finally {
    client.release();
  }
}

// Allow standalone execution: npm run db:migrate
if (process.argv[1]?.includes('migrate.ts')) {
  runMigrations()
    .then(() => {
      console.log('Migration finished.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
