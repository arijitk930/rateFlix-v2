// pages/PageNotFound.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function PageNotFound() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "404 — Page Not Found | RateFlix";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/search?query=${encodeURIComponent(query.trim())}`);
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 text-white flex items-center justify-center p-6">
      <div className="w-full max-w-5xl bg-transparent">
        <div className="relative bg-gray-800/60 backdrop-blur-sm rounded-2xl p-8 md:p-12 shadow-2xl border border-gray-700">
          {/* Decorative SVG / Illustration */}
          <div className="absolute -left-10 -top-10 opacity-10 pointer-events-none hidden md:block">
            <svg
              width="220"
              height="220"
              viewBox="0 0 200 200"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden
            >
              <rect
                x="0"
                y="0"
                width="200"
                height="200"
                rx="20"
                fill="url(#g)"
              />
              <g transform="translate(28,32)" fill="rgba(255,255,255,0.06)">
                <circle cx="40" cy="40" r="22" />
                <circle cx="108" cy="40" r="22" />
                <rect x="8" y="82" width="152" height="48" rx="6" />
              </g>
              <defs>
                <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
                  <stop offset="0" stopColor="#111827" />
                  <stop offset="1" stopColor="#0b1220" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          <div className="md:flex md:items-center gap-8">
            {/* Left: 404 graphic */}
            <div className="flex-shrink-0 mb-6 md:mb-0">
              <div className="w-44 h-44 md:w-56 md:h-56 rounded-lg bg-gradient-to-br from-[#6b46d7] to-[#2b6cb0] flex items-center justify-center shadow-xl transform transition-transform duration-500 hover:scale-105">
                <div className="text-center">
                  <h1 className="text-6xl md:text-7xl font-black leading-none -mb-1">
                    404
                  </h1>
                  <p className="text-xs md:text-sm opacity-90">
                    Page Not Found
                  </p>
                </div>
              </div>
            </div>

            {/* Right: content */}
            <div className="flex-1">
              <h2 className="text-2xl md:text-3xl font-bold mb-2">
                Oops — we can't find that page.
              </h2>
              <p className="text-gray-300 mb-6 max-w-xl">
                The movie you were looking for might have been moved, removed,
                or maybe you typed the URL wrong. Try searching for the movie,
                browse popular picks, or return home.
              </p>

              {/* Search form */}
              <form onSubmit={handleSearch} className="flex gap-3 mb-6">
                <label htmlFor="page-search" className="sr-only">
                  Search movies
                </label>
                <input
                  id="page-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search movies, e.g. Inception"
                  className="flex-1 min-w-0 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#7950f2] focus:border-transparent"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 bg-[#7950f2] hover:bg-[#6b46d7] text-white px-4 py-3 rounded-lg font-semibold transition"
                >
                  Search
                </button>
              </form>

              {/* Quick actions */}
              <div className="flex flex-wrap gap-3 items-center mb-6">
                <button
                  onClick={() => navigate(-1)}
                  className="bg-transparent border border-gray-700 hover:border-gray-600 text-gray-200 px-4 py-2 rounded-lg transition"
                  aria-label="Go back"
                >
                  ← Go back
                </button>

                <Link
                  to="/"
                  className="bg-white text-black px-4 py-2 rounded-lg font-medium shadow hover:brightness-95 transition"
                >
                  Home
                </Link>

                <Link
                  to="/browse"
                  className="bg-transparent border border-[#7950f2] text-[#dcd6ff] px-4 py-2 rounded-lg font-medium hover:bg-[#7950f2] hover:text-white transition"
                >
                  Browse movies
                </Link>
              </div>

              {/* Helpful links / suggestions */}
              <div className="text-sm text-gray-300">
                <p className="mb-2">Or try one of these:</p>
                <ul className="grid grid-cols-2 gap-2 md:grid-cols-3">
                  <li>
                    <Link
                      to="/browse?filter=popular"
                      className="text-[#c7b8ff] hover:underline"
                    >
                      Popular movies
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/browse?filter=top_rated"
                      className="text-[#c7b8ff] hover:underline"
                    >
                      Top rated
                    </Link>
                  </li>

                  <li>
                    <Link
                      to="/watchlist"
                      className="text-[#c7b8ff] hover:underline"
                    >
                      Your watchlist
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Small footer note */}
              <p className="mt-6 text-xs text-gray-500">
                If you think this is a bug, check your URL or{" "}
                <Link to="/contact" className="text-[#c7b8ff] hover:underline">
                  contact us
                </Link>
                .
              </p>
            </div>
          </div>
        </div>

        {/* Page footer (small) */}
        <div className="mt-6 text-center text-xs text-gray-500">
          © {new Date().getFullYear()} RateFlix — Made with{" "}
          <span className="text-red-400">❤️</span> by Arijit
        </div>
      </div>
    </main>
  );
}
