// pages/MovieDetails.jsx
import { useParams } from "react-router-dom";
import { useMovieDetails } from "../hooks/useMovieDetails";
import { useMovieVideos } from "../hooks/useMovieVideos";
import { useMovieCredits } from "../hooks/useMovieCredits";
import { useUserRating } from "../hooks/useUserRating";
import { useWatchlistLocal } from "../hooks/useWatchlistLocal";
import StarRating from "../components/StarRating";
import { Spinner } from "../components/Spinner";

function MovieDetails() {
  const { id } = useParams();
  const { data: movie, isLoading, error } = useMovieDetails(id);
  const { data: videos } = useMovieVideos(id);
  const { data: credits } = useMovieCredits(id);
  const { rating, setRating, hasRated } = useUserRating(id);
  const { isInWatchlist, toggle } = useWatchlistLocal();

  if (isLoading)
    return (
      <div className="flex justify-center py-16 bg-gray-900 min-h-screen">
        <Spinner />
      </div>
    );
  if (error) return <p className="text-red-500">Error loading movie</p>;

  return (
    <section className="p-6 md:p-12 text-white bg-gray-900 min-h-screen">
      <div className="flex flex-col md:flex-row gap-8">
        <img
          src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
          alt={movie.title}
          className="w-64 rounded-lg shadow-lg"
        />

        <div className="flex-1">
          <h1 className="text-3xl font-bold mb-4">{movie.title}</h1>
          <p className="text-gray-400 mb-2">
            Release Date: {movie.release_date}
          </p>
          <p className="text-yellow-400 mb-4">
            ⭐ {Number(movie.vote_average || 0).toFixed(1)}/10
          </p>
          <p className="text-lg leading-relaxed">{movie.overview}</p>

          {/* Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <StarRating
              maxRating={10}
              size={28}
              defaultRating={rating}
              onSetRating={setRating}
            />
            {hasRated && (
              <span className="text-sm text-gray-300">
                You rated this movie: {rating}/10
              </span>
            )}

            <button
              onClick={() =>
                toggle({
                  id: movie.id,
                  title: movie.title,
                  poster_path: movie.poster_path,
                  release_date: movie.release_date,
                  vote_average: movie.vote_average,
                })
              }
              className="px-4 py-2 rounded bg-[#2a2a2a] hover:bg-[#333] border border-transparent focus:border-[#7950f2]"
            >
              {isInWatchlist(movie.id)
                ? "Remove from Watchlist"
                : "Add to Watchlist"}
            </button>

            {videos?.results?.find?.(
              (v) => v.site === "YouTube" && v.type === "Trailer"
            ) && (
              <a
                href={`https://www.youtube.com/watch?v=${
                  videos.results.find(
                    (v) => v.site === "YouTube" && v.type === "Trailer"
                  ).key
                }`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded bg-red-600 hover:bg-red-700"
              >
                See Trailer
              </a>
            )}
          </div>

          {/* Extra info */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xl font-semibold mb-2">Details</h3>
              <p className="text-gray-300">
                Runtime: {movie.runtime ? `${movie.runtime} min` : "N/A"}
              </p>
              <p className="text-gray-300">
                Genres: {movie.genres?.map((g) => g.name).join(", ") || "N/A"}
              </p>
            </div>
            <div>
              <h3 className="text-xl font-semibold mb-2">Cast</h3>
              <ul className="text-gray-300 list-disc ml-5">
                {credits?.cast?.slice(0, 6).map((c) => (
                  <li key={c.cast_id || c.credit_id}>
                    {c.name} as {c.character}
                  </li>
                )) || null}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default MovieDetails;
