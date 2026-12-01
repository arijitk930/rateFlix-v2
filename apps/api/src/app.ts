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
  // Behind exactly one proxy in prod (Railway/Render, then the Next.js rewrite).
  app.set("trust proxy", 1);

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
