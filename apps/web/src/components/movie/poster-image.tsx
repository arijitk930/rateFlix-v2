import { tmdbImage } from "@rateflix/shared";
import { Film } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** TMDB poster with a typographic fallback when a film has no artwork. */
export function PosterImage({
  path,
  title,
  sizes = "(min-width: 1024px) 200px, 40vw",
  priority,
  className,
}: {
  path: string | null;
  title: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const src = tmdbImage(path, "w500");
  return (
    <div
      className={cn(
        "bg-seat relative aspect-[2/3] overflow-hidden rounded-[var(--radius-poster)] ring-1 ring-white/[0.06]",
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={`${title} poster`}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.045]"
        />
      ) : (
        <div className="text-muted-foreground flex h-full flex-col justify-between p-3">
          <Film className="size-5" aria-hidden />
          <span className="font-display text-foreground/80 text-xl">{title}</span>
        </div>
      )}
    </div>
  );
}
