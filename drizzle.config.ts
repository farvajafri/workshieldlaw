import { defineConfig } from 'drizzle-kit';

// Load DATABASE_URL from .env.local / .env when run locally (Node 20.12+).
for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(file);
  } catch {
    // file not present
  }
}

// `npm run db:push` applies lib/schema.ts to DATABASE_URL.
// Schema changes are additive, so existing rows are kept.
export default defineConfig({
  schema: './lib/schema.ts',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL! },
});
