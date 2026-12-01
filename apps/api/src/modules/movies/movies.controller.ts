import {
  DiscoverQuerySchema,
  ListQuerySchema,
  MovieIdParamSchema,
  MovieListKindSchema,
  SearchQuerySchema,
} from "@rateflix/shared";
import type { RequestHandler, Response } from "express";
import { parse } from "../../lib/validation";
import { getCommunityScore } from "../library/movie-store";
import * as movies from "./movies.service";

/**
 * Public TMDB-backed data is identical for every user, so browsers and the
 * Next.js server may reuse it briefly. User-specific state (my rating, watchlist)
 * is served from separate /me endpoints so these responses stay shareable.
 */
function publicCache(res: Response, maxAgeSeconds: number) {
  res.set(
    "Cache-Control",
    `public, max-age=${maxAgeSeconds}, stale-while-revalidate=${maxAgeSeconds * 5}`,
  );
}

export const getList: RequestHandler = async (req, res) => {
  const kind = parse(MovieListKindSchema, req.params.kind);
  const { page } = parse(ListQuerySchema, req.query);
  const data = await movies.getMovieList(kind, page);
  publicCache(res, 300);
  res.json(data);
};

export const getMovie: RequestHandler = async (req, res) => {
  const { id } = parse(MovieIdParamSchema, req.params);
  // TMDB data is cached for hours; the community score is read fresh (a PK lookup).
  const [detail, community] = await Promise.all([movies.getMovie(id), getCommunityScore(id)]);
  publicCache(res, 60);
  res.json({ ...detail, community });
};

export const getTrailers: RequestHandler = async (_req, res) => {
  const data = await movies.getTrendingTrailers();
  publicCache(res, 600);
  res.json(data);
};

export const search: RequestHandler = async (req, res) => {
  const query = parse(SearchQuerySchema, req.query);
  const data = await movies.searchMovies(query);
  publicCache(res, 120);
  res.json(data);
};

export const discover: RequestHandler = async (req, res) => {
  const query = parse(DiscoverQuerySchema, req.query);
  const data = await movies.discoverMovies(query);
  publicCache(res, 300);
  res.json(data);
};

export const getGenres: RequestHandler = async (_req, res) => {
  const data = await movies.getGenres();
  publicCache(res, 3_600);
  res.json(data);
};
