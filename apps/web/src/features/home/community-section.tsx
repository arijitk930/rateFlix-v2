import type { Review } from "@rateflix/shared";
import { tmdbImage } from "@rateflix/shared";
import Image from "next/image";
import Link from "next/link";
import { ScoreBadge } from "@/components/movie/score-badge";
import { ReviewCard } from "@/components/review/review-card";
import { RelativeTime } from "@/components/ui-extra/relative-time";
import { UserAvatar } from "@/components/user/user-avatar";

/**
 * Latest reviews from the community. The newest gets a large, backdrop-lit
 * feature; the rest sit in a quieter list beside it.
 */
export function CommunitySection({ reviews }: { reviews: Review[] }) {
  const [featured, ...rest] = reviews;
  if (!featured) return null;
  const backdrop = tmdbImage(featured.movie.backdropPath, "w1280");

  return (
    <section className="mx-auto w-full max-w-[1400px] px-5 md:px-10">
      <h2 className="font-display text-4xl md:text-5xl">From the community</h2>
      <p className="text-muted-foreground mb-8 mt-2">What people are writing about this week.</p>

      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr]">
        <article className="border-border group relative isolate min-h-[420px] overflow-hidden rounded-[var(--radius-3xl)] border">
          {backdrop && (
            <Image
              src={backdrop}
              alt=""
              fill
              sizes="(min-width:1024px) 55vw, 100vw"
              className="-z-10 object-cover transition-transform duration-[1200ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
            />
          )}
          <div
            aria-hidden
            className="from-card via-card/75 absolute inset-0 -z-10 bg-gradient-to-t via-45% to-transparent"
          />
          <div className="flex h-full flex-col justify-end gap-6 p-6 md:p-10">
            <div className="flex items-center gap-3">
              <UserAvatar user={featured.author} className="size-10" />
              <div>
                <Link
                  href={`/u/${featured.author.username}`}
                  className="font-medium hover:underline"
                >
                  {featured.author.displayName}
                </Link>
                <p className="text-muted-foreground text-sm">
                  on{" "}
                  <Link
                    href={`/movie/${featured.movie.id}`}
                    className="text-foreground hover:underline"
                  >
                    {featured.movie.title}
                  </Link>
                  , <RelativeTime date={featured.createdAt} />
                </p>
              </div>
              {featured.authorRating !== null && (
                <ScoreBadge
                  score={featured.authorRating}
                  variant="solid"
                  label="Their rating"
                  className="ml-auto h-8 min-w-11 text-sm"
                />
              )}
            </div>
            <blockquote
              className={
                featured.hasSpoilers
                  ? ""
                  : "font-display text-balance text-3xl leading-[1.05] md:text-[2.6rem]"
              }
            >
              {featured.hasSpoilers ? (
                <span className="text-muted-foreground">
                  This review contains spoilers. Open the film to read it.
                </span>
              ) : (
                <span className="line-clamp-6">{featured.body}</span>
              )}
            </blockquote>
          </div>
        </article>

        <div className="divide-border divide-y">
          {rest.slice(0, 3).map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              showMovie
              clamp
              className="py-6 first:pt-0"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
