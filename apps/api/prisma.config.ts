import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

dotenv.config({ quiet: true });

/**
 * The Prisma CLI (migrate, studio) needs a direct, non-pooled connection:
 * migrations use session-level features that PgBouncer's transaction mode
 * doesn't support. The running app uses the pooled DATABASE_URL instead
 * (see src/lib/prisma.ts).
 *
 * `process.env` rather than `env()` so `prisma generate` works without a
 * database URL (e.g. in CI).
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
