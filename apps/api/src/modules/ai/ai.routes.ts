import { AiDiscoverSchema, MovieIdParamSchema, SpoilerCheckSchema } from "@rateflix/shared";
import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { createRateLimiter } from "../../middleware/rate-limit";
import { parse } from "../../lib/validation";
import { aiDiscover } from "./discover.service";
import { checkSpoilers } from "./spoilers.service";
import { getAiSummary } from "./summary.service";

// Each request can cost a model call; keep them modest.
const discoverLimiter = createRateLimiter({ windowMs: 15 * 60_000, limit: 15 });
const spoilerLimiter = createRateLimiter({ windowMs: 15 * 60_000, limit: 30 });

export const aiRouter = Router();

aiRouter.get("/movies/:id/ai-summary", async (req, res) => {
  const { id } = parse(MovieIdParamSchema, req.params);
  const summary = await getAiSummary(id);
  // Summaries only change when reviews accumulate; let caches share them briefly.
  res.set("Cache-Control", "public, max-age=120, stale-while-revalidate=600");
  res.json(summary);
});

aiRouter.post("/ai/discover", discoverLimiter, async (req, res) => {
  const { prompt } = parse(AiDiscoverSchema, req.body);
  res.json(await aiDiscover(prompt));
});

aiRouter.post("/ai/spoiler-check", requireAuth, spoilerLimiter, async (req, res) => {
  const { movieId, body } = parse(SpoilerCheckSchema, req.body);
  res.json(await checkSpoilers(movieId, body));
});
