import { Pool as NeonPool } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-serverless';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const connectionString =
  process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/performance_tracker';

function createDb() {
  if (connectionString.includes('neon.tech')) {
    const pool = new NeonPool({ connectionString });
    return drizzleNeon(pool, { schema });
  }
  const pool = new Pool({ connectionString });
  return drizzlePg(pool, { schema });
}

export const db = createDb();
