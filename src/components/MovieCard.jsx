import { Link } from "react-router-dom";

function MovieCard({ id, title, poster, rating, releaseDate }) {
  const year = releaseDate ? new Date(releaseDate).getFullYear() : "N/A";

  return (
    <Link to={`/movie/${id}`}>
      <div
        className="relative group cursor-pointer min-w-[150px] md:min-w-[200px] lg:min-w-[240px] 
      rounded-xl overflow-hidden shadow-md bg-gray-800"
      >
        {/* Poster */}
        <img
          src={poster}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
        />

        {/* Gradient overlay bottom */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-90" />

        {/* Rating badge */}

        <span className="absolute top-2 right-2 bg-yellow-500 text-black text-xs md:text-sm font-bold px-2 py-1 rounded-md shadow">
          ⭐ {rating ? rating.toFixed(1) : "N/A"}
        </span>

        {/* Play button overlay */}
        <div
          className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 
        transition bg-black/40"
        >
          <button
            className="border cursor-pointer border-red-500 text-red-500 px-5 py-2 md:px-6 md:py-3 
                   rounded-lg font-semibold tracking-wide 
                   hover:bg-red-500 hover:text-white transition duration-300"
          >
            View Details
          </button>
        </div>

        {/* Title + Year */}
        <div className="absolute bottom-2 left-2 text-left">
          <h3 className="text-white text-sm md:text-base font-semibold drop-shadow-md">
            {title}
          </h3>
          <p className="text-gray-300 text-xs md:text-sm">{year}</p>
        </div>
      </div>
    </Link>
  );
}

export default MovieCard;
