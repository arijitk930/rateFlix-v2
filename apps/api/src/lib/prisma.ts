import { PrismaPg } from "@prisma/adapter-pg";
import { env, isProd } from "../config/env";
import { PrismaClient } from "../generated/prisma/client";

/**
 * One PrismaClient (and so one pg connection pool) per process.
 *
 * The Express API is a long-running Node server, so it uses node-postgres over
 * TCP against Neon's *pooled* endpoint (PgBouncer). The serverless driver
 * (@neondatabase/serverless) is meant for short-lived edge/serverless
 * functions and isn't needed here.
 */
/**
 * Neon connection strings say `sslmode=require`. node-postgres currently
 * treats that as `verify-full` (certificate + hostname checked) but will
 * weaken it to libpq semantics in pg v9. Pin the strict behaviour explicitly.
 */
export function withStrictSsl(connectionString: string): string {
  const url = new URL(connectionString);
  const mode = url.searchParams.get("sslmode");
  if (mode === "require" || mode === "prefer" || mode === "verify-ca") {
    url.searchParams.set("sslmode", "verify-full");
  }
  return url.toString();
}

function createPrismaClient() {
  const adapter = new PrismaPg({
    connectionString: withStrictSsl(env.DATABASE_URL),
    max: 10,
    // Neon scales compute to zero; allow time for a cold start.
    connectionTimeoutMillis: 15_000,
    idleTimeoutMillis: 30_000,
  });
  return new PrismaClient({ adapter, log: isProd ? ["error"] : ["warn", "error"] });
}

// Reuse across tsx watch reloads in development.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (!isProd) globalForPrisma.prisma = prisma;
