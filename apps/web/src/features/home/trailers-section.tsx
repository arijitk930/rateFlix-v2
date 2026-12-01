import type { TrailerCard } from "@rateflix/shared";
import { tmdbImage } from "@rateflix/shared";
import { Play } from "lucide-react";
import Image from "next/image";
import { ShelfScroller } from "@/components/movie/shelf-scroller";
import { TrailerDialog } from "@/components/movie/trailer-dialog";

export function TrailersSection({ trailers }: { trailers: TrailerCard[] }) {
  if (trailers.length === 0) return null;
  return (
    <section className="mx-auto w-full max-w-[1400px] px-5 md:px-10">
      <h2 className="font-display text-4xl md:text-5xl">New trailers</h2>
      <p className="text-muted-foreground mb-6 mt-2">
        For the films everyone is talking about today.
      </p>
      <ShelfScroller label="New trailers">
        {trailers.map((t) => {
          const still =
            tmdbImage(t.backdropPath, "w780") ??
            `https://i.ytimg.com/vi/${t.trailer.key}/hqdefault.jpg`;
          return (
            <div key={t.movieId} className="w-[78vw] shrink-0 snap-start sm:w-[420px]">
              <TrailerDialog youtubeKey={t.trailer.key} title={t.title}>
                <button
                  type="button"
                  className="ring-border group relative block aspect-video w-full overflow-hidden rounded-[var(--radius-xl)] text-left ring-1"
                  aria-label={`Play ${t.title} trailer`}
                >
                  <Image
                    src={still}
                    alt=""
                    fill
                    sizes="(min-width: 640px) 420px, 78vw"
                    className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-105"
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent"
                  />
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white">
                    <span className="font-display text-2xl leading-none">{t.title}</span>
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:bg-white group-hover:text-black">
                      <Play className="size-4 fill-current" />
                    </span>
                  </span>
                </button>
              </TrailerDialog>
            </div>
          );
        })}
      </ShelfScroller>
    </section>
  );
}
