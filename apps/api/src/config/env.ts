import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

/** Empty strings in .env mean "not set". */
const optional = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined);

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  /** Public URL of the web app; used for links in emails and the origin check. */
  APP_URL: z.url().default("http://localhost:3000"),
  /** Comma-separated list of browser origins allowed by CORS. */
  WEB_ORIGIN: z
    .string()
    .default("http://localhost:3000")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),

  /**
   * How many reverse proxies sit in front of the API (Express "trust proxy").
   * Rate limiting keys on the client IP, which is only correct when this matches
   * the real number of hops: too low and visitors share a bucket (a proxy's IP),
   * too high and clients can spoof X-Forwarded-For.
   */
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),

  /** Neon pooled connection string (host contains "-pooler"). */
  DATABASE_URL: z
    .string()
    .startsWith("postgres", "DATABASE_URL must be a Postgres connection string"),

  TMDB_API_KEY: z.string().min(1, "TMDB_API_KEY is required"),

  // Auth
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(15 * 60),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),

  // Email (Resend). Without a key, emails are printed to the console instead.
  RESEND_API_KEY: optional,
  EMAIL_FROM: z.string().default("RateFlix <onboarding@resend.dev>"),

  // AI (Groq). Without a key, AI features report themselves as unavailable.
  GROQ_API_KEY: optional,
  /** Used where writing quality shows (review summaries). */
  GROQ_MODEL_QUALITY: z.string().default("openai/gpt-oss-120b"),
  /** Used for quick structured tasks (search parsing, spoiler checks). */
  GROQ_MODEL_FAST: z.string().default("openai/gpt-oss-20b"),

  // Images (Cloudinary). Without it, avatar upload responds 503.
  CLOUDINARY_URL: optional,
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";
export const isTest = env.NODE_ENV === "test";

/** Origins allowed to make state-changing requests. */
export const allowedOrigins = new Set([...env.WEB_ORIGIN, new URL(env.APP_URL).origin]);
