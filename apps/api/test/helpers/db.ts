import { prisma } from "../../src/lib/prisma";

/** True when TEST_DATABASE_URL is configured; DB suites use describe.skipIf(!hasTestDb). */
export const hasTestDb = Boolean(process.env.TEST_DATABASE_URL);

const TABLES = [
  "ai_summaries",
  "review_likes",
  "reviews",
  "ratings",
  "watchlist_items",
  "follows",
  "movie_stats",
  "movies",
  "email_tokens",
  "refresh_tokens",
  "users",
];

/** Wipe every table. Refuses to run unless connected to the test database. */
export async function resetDb() {
  const url = process.env.DATABASE_URL;
  if (
    !hasTestDb ||
    url !== process.env.TEST_DATABASE_URL ||
    url === process.env.RATEFLIX_PROD_DATABASE_URL
  ) {
    throw new Error("resetDb() refused: not connected to TEST_DATABASE_URL");
  }
  await prisma.$executeRawUnsafe(
    `TRUNCATE ${TABLES.map((t) => `"${t}"`).join(", ")} RESTART IDENTITY CASCADE`,
  );
}
