import type { Review } from "@rateflix/shared";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { PosterImage } from "../movie/poster-image";
import { RelativeTime } from "../ui-extra/relative-time";
import { ScoreBadge } from "../movie/score-badge";
import { UserAvatar } from "../user/user-avatar";
import { LikeButton } from "./like-button";
import { SpoilerText } from "./spoiler-text";

/**
 * A review. `showMovie` adds the film's poster and title (feeds, home,
 * profiles); on a movie page the film is implied, so it's left out.
 */
export function ReviewCard({
  review,
  showMovie,
  viewerUsername,
  clamp,
  className,
}: {
  review: Review;
  showMovie?: boolean;
  viewerUsername?: string;
  clamp?: boolean;
  className?: string;
}) {
  const isOwn = viewerUsername === review.author.username;
  // A real edit, not the write that created it (allow a minute of slack).
  const edited =
    new Date(review.updatedAt).getTime() - new Date(review.createdAt).getTime() > 60_000;

  return (
    <article className={cn("flex gap-4", className)}>
      {showMovie && (
        <Link
          href={`/movie/${review.movie.id}`}
          className="w-16 shrink-0 sm:w-20"
          tabIndex={-1}
          aria-hidden
        >
          <PosterImage path={review.movie.posterPath} title={review.movie.title} sizes="80px" />
        </Link>
      )}
      <div className="min-w-0 flex-1 space-y-3">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link
            href={`/u/${review.author.username}`}
            className="flex items-center gap-2.5 rounded-full"
          >
            <UserAvatar user={review.author} className="size-8" />
            <span className="font-medium hover:underline">{review.author.displayName}</span>
          </Link>
          {review.authorRating !== null && (
            <ScoreBadge score={review.authorRating} variant="solid" label="Their rating" />
          )}
          <span className="text-muted-foreground text-sm">
            <RelativeTime date={review.createdAt} suffix={edited ? ", edited" : undefined} />
          </span>
        </header>
        {showMovie && (
          <Link
            href={`/movie/${review.movie.id}`}
            className="font-display block text-2xl hover:underline"
          >
            {review.movie.title}
            {review.movie.year && (
              <span className="text-muted-foreground ml-2">{review.movie.year}</span>
            )}
          </Link>
        )}
        <SpoilerText body={review.body} hasSpoilers={review.hasSpoilers} clamp={clamp} />
        <LikeButton
          reviewId={review.id}
          initialLiked={review.likedByMe}
          initialCount={review.likeCount}
          disabled={isOwn}
        />
      </div>
    </article>
  );
}
