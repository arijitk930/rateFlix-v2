import { Router } from "express";
import * as controller from "./movies.controller";

export const moviesRouter = Router();
// Static segments must be registered before "/:id".
moviesRouter.get("/lists/:kind", controller.getList);
moviesRouter.get("/trailers", controller.getTrailers);
moviesRouter.get("/:id", controller.getMovie);

export const catalogRouter = Router();
catalogRouter.get("/search", controller.search);
catalogRouter.get("/discover", controller.discover);
catalogRouter.get("/genres", controller.getGenres);
