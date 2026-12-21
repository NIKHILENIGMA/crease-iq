import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const connectionString =
  process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/performance_tracker';

function createDb(): NodePgDatabase<typeof schema> {
  if (connectionString.includes('neon.tech')) {
    const sql = neon(connectionString);
    return drizzleNeon(sql, { schema }) as unknown as NodePgDatabase<typeof schema>;
  }
  const pool = new Pool({ connectionString });
  return drizzlePg(pool, { schema });
}

export const db = createDb();
