-- Integrity rules Prisma can't express in the schema.
ALTER TABLE "ratings"
  ADD CONSTRAINT "ratings_score_range" CHECK ("score" BETWEEN 1 AND 10);

ALTER TABLE "movie_stats"
  ADD CONSTRAINT "movie_stats_counts_non_negative"
  CHECK ("ratingCount" >= 0 AND "ratingSum" >= 0 AND "reviewCount" >= 0);

ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_like_count_non_negative" CHECK ("likeCount" >= 0),
  ADD CONSTRAINT "reviews_body_not_blank" CHECK (length(btrim("body")) > 0);

ALTER TABLE "follows"
  ADD CONSTRAINT "follows_no_self_follow" CHECK ("followerId" <> "followingId");
