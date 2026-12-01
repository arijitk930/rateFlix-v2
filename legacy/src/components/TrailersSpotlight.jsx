import { useDailyTrailers } from "../hooks/useDailyTrailers";

function TrailersSpotlight() {
  const { trailers, isLoading, error } = useDailyTrailers();

  if (isLoading) return <p className="text-white px-6">Loading...</p>;
  if (error)
    return <p className="text-red-500 px-6">Failed to load trailers</p>;
  if (!trailers.length) return null;

  return (
    <section className="w-full py-8 md:py-12 px-4 md:px-16 bg-gradient-to-b from-gray-900 to-gray-900/80">
      <div className="md:px-16">
        <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-white mb-6">
          Trailers Spotlight
        </h2>
        <p className="relative bottom-3 text-gray-400 mb-6 md:mb-8 text-sm md:text-base">
          🎬 Catch the hottest trailers — straight from the big screen to your
          home!
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {trailers.map((t) => (
            <a
              key={t.id}
              href={`https://www.youtube.com/watch?v=${t.key}`}
              target="_blank"
              rel="noreferrer"
              className="relative group rounded-xl overflow-hidden bg-black/40 border border-gray-800"
            >
              <img
                src={`https://img.youtube.com/vi/${t.key}/hqdefault.jpg`}
                alt="Trailer thumbnail"
                className="w-full h-48 object-cover group-hover:opacity-90 transition"
              />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition bg-black/40">
                <span className="px-4 py-2 rounded bg-red-600 text-white font-semibold">
                  Watch
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export default TrailersSpotlight;
