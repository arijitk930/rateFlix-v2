import { Router } from "express";
import { healthRouter } from "./modules/health/health.routes";
import { catalogRouter, moviesRouter } from "./modules/movies/movies.routes";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/movies", moviesRouter);
apiRouter.use("/", catalogRouter);
