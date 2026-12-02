import dotenv from "dotenv";

// Load .env first so TEST_* variables are available, then force test settings.
dotenv.config({ quiet: true });

process.env.NODE_ENV = "test";
process.env.TMDB_API_KEY ||= "test-tmdb-key";
process.env.JWT_ACCESS_SECRET = "test-secret-test-secret-test-secret-1234";
process.env.BCRYPT_ROUNDS = "4";
process.env.APP_URL = "http://localhost:3000";
process.env.WEB_ORIGIN = "http://localhost:3000";
// Never send real emails or upload real images from tests.
process.env.RESEND_API_KEY = "";
process.env.CLOUDINARY_URL = "";
// AI calls are mocked in tests; never hit Groq.
process.env.GROQ_API_KEY = "test-groq-key";

// Remember the real (production) URL so test helpers can refuse to touch it.
process.env.RATEFLIX_PROD_DATABASE_URL = process.env.DATABASE_URL ?? "";

// Integration tests only ever run against the dedicated Neon "test" branch.
// Without it, DATABASE_URL points nowhere and DB suites are skipped.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL || "postgresql://test:test@localhost:5432/rateflix_test";
