import { env } from "./config/env";
import { createApp } from "./app";

console.log(`Starting RateFlix API on port ${env.PORT} (${env.NODE_ENV})…`);

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`RateFlix API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

// Fail loudly instead of leaving a half-started process behind.
server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `Port ${env.PORT} is already in use. Stop the other process using it ` +
        `(on Windows: netstat -ano | findstr :${env.PORT}) or set PORT in apps/api/.env.`,
    );
  } else {
    console.error("The API server could not start:", err);
  }
  process.exit(1);
});

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down…`);
  server.close(() => process.exit(0));
  // Force-exit if connections don't drain in time.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
