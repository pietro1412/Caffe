import { drizzle as drizzleVercel } from 'drizzle-orm/vercel-postgres';
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js';
import { sql as vercelSql } from '@vercel/postgres';
import postgres from 'postgres';
import * as schema from './schema';

// Use postgres-js for local development, vercel-postgres for production
const isVercel = process.env.VERCEL === '1';

let db: ReturnType<typeof drizzleVercel> | ReturnType<typeof drizzlePostgres>;

if (isVercel) {
  db = drizzleVercel(vercelSql, { schema });
} else {
  const connectionString = process.env.POSTGRES_URL!;
  const client = postgres(connectionString);
  db = drizzlePostgres(client, { schema });
}

export { db };
export * from './schema';
