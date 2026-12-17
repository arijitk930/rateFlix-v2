import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env, isProd, isTest } from "./config/env";
import { errorHandler, notFound } from "./middleware/error-handler";
import { originCheck } from "./middleware/origin-check";
import { apiLimiter } from "./middleware/rate-limit";
import { apiRouter } from "./routes";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  // Number of reverse proxies in front of the API; see TRUST_PROXY_HOPS in config/env.ts.
  // Production logs (morgan) show the IP the rate limiter sees, so the right value can be checked there.
  app.set("trust proxy", env.TRUST_PROXY_HOPS);

  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  if (!isTest) app.use(morgan(isProd ? "combined" : "dev"));

  app.use("/api", apiLimiter, originCheck, apiRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
