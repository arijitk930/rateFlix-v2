import type { PublicProfile } from "@rateflix/shared";
import { format } from "date-fns";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { PosterCard } from "@/components/movie/poster-card";
import { ReviewCard } from "@/components/review/review-card";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user/user-avatar";
import { CountUp } from "@/components/ui-extra/count-up";
import { Reveal } from "@/components/ui-extra/reveal";
import { ProfileActions } from "@/features/profile/profile-actions";
import { ProfileCharts } from "@/features/profile/profile-charts";
import { ProfileTabs } from "@/features/profile/profile-tabs";
import { getProfile, getUserRatings, getUserReviews, getUserStats } from "@/lib/data/catalog";

export async function generateMetadata({ params }: PageProps<"/u/[username]">): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfile(username.toLowerCase());
  if (!profile) return { title: "Profile not found" };
  return {
    title: `${profile.displayName} (@${profile.username})`,
    description:
      profile.bio ??
      `${profile.displayName} has rated ${profile.stats.ratings} films and written ${profile.stats.reviews} reviews on RateFlix.`,
  };
}

export default function ProfilePage(props: PageProps<"/u/[username]">) {
  return (
    <Suspense
      fallback={
        <ViewTransition exit="skeleton-out" default="none">
          <ProfileSkeleton />
        </ViewTransition>
      }
    >
      <ViewTransition enter="content-in" default="none">
        <ProfileContent params={props.params} />
      </ViewTransition>
    </Suspense>
  );
}

async function ProfileContent({ params }: Pick<PageProps<"/u/[username]">, "params">) {
  const username = (await params).username.toLowerCase();
  const profile = await getProfile(username);
  if (!profile) notFound();

  const [stats, ratings, reviews] = await Promise.all([
    getUserStats(username),
    getUserRatings(username),
    getUserReviews(username),
  ]);

  return (
    <div className="mx-auto max-w-[1400px] space-y-16 px-5 pt-28 md:px-10 md:pt-36">
      <Header profile={profile} />
      <Reveal>
        <ProfileCharts stats={stats} />
      </Reveal>
      <Reveal>
        <ProfileTabs
          tabs={[
            {
              value: "ratings",
              label: `Ratings ${profile.stats.ratings}`,
              content:
                ratings.items.length === 0 ? (
                  <Empty>No ratings yet.</Empty>
                ) : (
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {ratings.items.map((r) => (
                      <li key={r.movie.id}>
                        <PosterCard
                          movie={r.movie}
                          mine={{ score: r.score, inWatchlist: false }}
                          sizes="(min-width: 1024px) 16vw, (min-width: 640px) 31vw, 47vw"
                        />
                      </li>
                    ))}
                  </ul>
                ),
            },
            {
              value: "reviews",
              label: `Reviews ${profile.stats.reviews}`,
              content:
                reviews.items.length === 0 ? (
                  <Empty>No reviews yet.</Empty>
                ) : (
                  <ul className="divide-border max-w-3xl divide-y">
                    {reviews.items.map((review) => (
                      <li key={review.id} className="py-7 first:pt-0">
                        <ReviewCard review={review} showMovie />
                      </li>
                    ))}
                  </ul>
                ),
            },
          ]}
        />
      </Reveal>
    </div>
  );
}

function Header({ profile }: { profile: PublicProfile }) {
  const stats = [
    { label: "Ratings", value: profile.stats.ratings },
    { label: "Reviews", value: profile.stats.reviews },
    { label: "Followers", value: profile.stats.followers },
    { label: "Following", value: profile.stats.following },
  ];
  return (
    <header className="grid gap-8 md:grid-cols-[auto_1fr_auto] md:items-end">
      <UserAvatar user={profile} className="size-28 text-4xl ring-2 md:size-36" />
      <div className="min-w-0">
        <h1 className="font-display text-balance text-[clamp(3rem,7vw,5.5rem)]">
          {profile.displayName}
        </h1>
        <p className="text-muted-foreground mt-2">
          @{profile.username}, joined {format(new Date(profile.joinedAt), "MMMM yyyy")}
        </p>
        {profile.bio && <p className="text-foreground/85 mt-4 max-w-xl text-lg">{profile.bio}</p>}
        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="text-muted-foreground text-sm">{s.label}</dt>
              <dd className="font-display tabular text-3xl">
                <CountUp value={s.value} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <ProfileActions username={profile.username} />
    </header>
  );
}

function Empty({ children }: { children: string }) {
  return (
    <p className="border-border text-muted-foreground rounded-[var(--radius-2xl)] border border-dashed p-8">
      {children}
    </p>
  );
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-[1400px] space-y-12 px-5 pt-28 md:px-10 md:pt-36">
      <div className="flex items-end gap-8">
        <Skeleton className="size-28 rounded-full md:size-36" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-16 w-2/3" />
          <Skeleton className="h-5 w-48" />
        </div>
      </div>
      <Skeleton className="h-64 w-full rounded-[var(--radius-2xl)]" />
    </div>
  );
}
