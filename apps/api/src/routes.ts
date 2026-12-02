import { Router } from "express";
import { aiRouter } from "./modules/ai/ai.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { followsRouter } from "./modules/follows/follows.routes";
import { healthRouter } from "./modules/health/health.routes";
import { meLibraryRouter } from "./modules/me/me.routes";
import { catalogRouter, moviesRouter } from "./modules/movies/movies.routes";
import { ratingsRouter } from "./modules/ratings/ratings.routes";
import { reviewsRouter } from "./modules/reviews/reviews.routes";
import { meRouter, usersRouter } from "./modules/users/users.routes";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);

// Social routes use full paths (/movies/:id/rating, /users/:username/reviews, …)
// and are registered before the generic /movies/:id and /users/:username routes.
apiRouter.use(aiRouter);
apiRouter.use(ratingsRouter);
apiRouter.use(reviewsRouter);
apiRouter.use(followsRouter);
apiRouter.use(meLibraryRouter);

apiRouter.use("/me", meRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/movies", moviesRouter);
apiRouter.use("/", catalogRouter);
