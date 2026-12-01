import { Router } from "express";
import createError from "http-errors";
import { prisma } from "../../lib/prisma";

export const healthRouter = Router();

/** Liveness: the process is up. Never touches dependencies. */
healthRouter.get("/", (_req, res) => {
  res.json({ status: "ok", uptime: Math.round(process.uptime()) });
});

/** Readiness: the database answers. Used by deploy health checks. */
healthRouter.get("/db", async (_req, res) => {
  const started = Date.now();
  try {
    const [row] = await prisma.$queryRaw<{ version: string }[]>`SELECT version() AS version`;
    res.set("Cache-Control", "no-store");
    res.json({
      status: "ok",
      database: row?.version.split(" ").slice(0, 2).join(" ") ?? "unknown",
      latencyMs: Date.now() - started,
    });
  } catch (err) {
    console.error("Database health check failed", err);
    throw createError(503, "Database unavailable");
  }
});
