import { Router } from "express";
import { authRouter } from "./modules/auth/auth.routes";
import { healthRouter } from "./modules/health/health.routes";
import { catalogRouter, moviesRouter } from "./modules/movies/movies.routes";
import { meRouter, usersRouter } from "./modules/users/users.routes";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/me", meRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/movies", moviesRouter);
apiRouter.use("/", catalogRouter);
