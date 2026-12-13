import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

type DB = NeonHttpDatabase<typeof schema>;

let instance: DB | null = null;

// Neon (production) is reached over HTTP. Any other Postgres URL, such as a
// local database for development, goes through node-postgres. Both expose the
// same Drizzle query builder; the app only uses builder calls they share.
function getDb(): DB {
  if (instance) return instance;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  const isNeon = /neon\.tech|neon\.build/.test(url) || process.env.DB_DRIVER === 'neon';
  instance = isNeon
    ? drizzleNeon(neon(url), { schema })
    : (drizzlePg(new Pool({ connectionString: url }), { schema }) as unknown as DB);
  return instance;
}

// Lazy so `next build` can import this module without DATABASE_URL set.
export const db = new Proxy({} as DB, {
  get(_, prop) {
    const real = getDb() as unknown as Record<string | symbol, unknown>;
    const value = real[prop];
    return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(real) : value;
  },
});
