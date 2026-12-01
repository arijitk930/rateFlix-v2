import { tmdbImage } from "@rateflix/shared";
import Image from "next/image";
import { Logo } from "@/components/layout/logo";
import { getMovieList } from "@/lib/data/catalog";

/** Split screen: a slowly rising wall of posters beside the form. */
export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const [popular, topRated] = await Promise.all([
    getMovieList("popular").catch(() => null),
    getMovieList("top_rated").catch(() => null),
  ]);
  const posters = [...(popular?.results ?? []), ...(topRated?.results ?? [])]
    .filter((m) => m.posterPath)
    .slice(0, 24);
  const columns = [0, 1, 2].map((c) => posters.filter((_, i) => i % 3 === c));

  return (
    <div className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <aside aria-hidden className="bg-card relative hidden overflow-hidden lg:block">
        <div className="absolute inset-0 grid grid-cols-3 gap-4 px-6 opacity-80 [mask-image:linear-gradient(to_bottom,transparent,black_15%,black_85%,transparent)]">
          {columns.map((column, c) => (
            <div key={c} className={c === 1 ? "-mt-24" : ""}>
              {/* Each column is doubled so the upward loop is seamless. */}
              <div
                className="animate-marquee-up space-y-4"
                style={{ animationDuration: `${70 + c * 18}s` }}
              >
                {[...column, ...column].map((m, i) => (
                  <div
                    key={`${m.id}-${i}`}
                    className="relative aspect-[2/3] overflow-hidden rounded-[var(--radius-poster)]"
                  >
                    <Image
                      src={tmdbImage(m.posterPath, "w342")!}
                      alt=""
                      fill
                      sizes="15vw"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="to-background/90 absolute inset-0 bg-gradient-to-r from-transparent via-transparent" />
        <div className="bg-background/70 absolute bottom-10 left-10 max-w-sm rounded-[var(--radius-2xl)] p-6 backdrop-blur-xl">
          <p className="font-display text-balance text-4xl">
            Every film you watch, scored and remembered.
          </p>
        </div>
      </aside>

      <div className="flex flex-col px-5 py-8 sm:px-10">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          {children}
        </div>
      </div>
    </div>
  );
}
