import Button from "./Button";
import { useHeroBackdrop } from "../hooks/useHeroBackdrop";
import { useMovieVideos } from "../hooks/useMovieVideos";

function Hero() {
  const { hero } = useHeroBackdrop();
  const { data: heroVideos } = useMovieVideos(hero?.id);
  const trailerKey = heroVideos?.results?.find?.(
    (v) => v.site === "YouTube" && v.type === "Trailer"
  )?.key;
  const bgUrl = hero?.backdrop_path
    ? `https://image.tmdb.org/t/p/original${hero.backdrop_path}`
    : "/hero.jpg";
  return (
    <section
      className="w-full min-h-[60vh] md:h-[80vh] relative flex flex-col items-center justify-center text-center px-4"
      style={{
        backgroundImage: `url(${bgUrl})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/40 to-black/80"></div>

      {/* Content */}
      <div className="relative z-10 flex flex-col gap-2 items-center">
        <div className="flex items-center gap-3 mb-2">
          <span className="inline-flex items-center gap-1 text-yellow-400 font-semibold">
            ⭐ {Number(hero?.vote_average || 0).toFixed(1)}
          </span>
          {hero?.release_date && (
            <span className="text-gray-300 text-sm">
              {new Date(hero.release_date).getFullYear()}
            </span>
          )}
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold font-hero text-white drop-shadow-lg">
          {hero?.title || "Discover Your Next Favorite"}
        </h1>
        <p className="text-sm sm:text-base md:text-lg text-gray-200 mt-2 max-w-2xl md:max-w-3xl line-clamp-3">
          {hero?.overview ||
            "Rate, track and explore movies tailored to your taste."}
        </p>
        <div className="mt-4 md:mt-6 flex flex-col sm:flex-row gap-3 sm:gap-4">
          {trailerKey ? (
            <a
              href={`https://www.youtube.com/watch?v=${trailerKey}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center px-6 py-3 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold"
            >
              Watch Trailer
            </a>
          ) : null}

          {hero?.id && (
            <Button type="primary" to={`/movie/${hero.id}`}>
              View Details
            </Button>
          )}

          <Button type="secondary" to="/browse">
            Explore Movies
          </Button>
        </div>
        {!hero && (
          <p className="text-gray-400 text-xs mt-3">
            Using fallback image until trending data loads
          </p>
        )}
      </div>
    </section>
  );
}

export default Hero;
