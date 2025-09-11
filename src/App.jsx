import React from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Homepage from "./pages/Homepage";
import Browse from "./pages/Browse";
import MovieDetails from "./pages/MovieDetails";
import Watchlist from "./pages/Watchlist";
import Profile from "./pages/Profile";
import SearchResults from "./pages/SearchResults";
import PageNotFound from "./pages/PageNotFound";
import { NavBar } from "./components/NavBar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import Footer from "./components/Footer";
/* import { useMovies } from "./hooks/useMovie.js";
import { useSelection } from "./hooks/useSelection.js";
import { useWatched } from "./hooks/useWatched.js";
import { NavBar } from "./components/NavBar.jsx";
import { Loader } from "./components/Loader.jsx";
import { ErrorMessage } from "./components/ErrorMessage.jsx";
import { NumResults } from "./components/NumResults.jsx";
import { Search } from "./components/Search.jsx";
import { Main } from "./components/Main.jsx";
import { Box } from "./components/Box.jsx";
import { MovieList } from "./components/MovieList.jsx";
import { MovieDetails } from "./components/MovieDetails.jsx";
import { WatchedMoviesList } from "./components/WatchedMoviesList.jsx";
import { WatchedSummary } from "./components/WatchedSummary.jsx"; */

export const BASE_URL = import.meta.env.DEV
  ? "https://api.themoviedb.org/3"
  : "/api/tmdb";
export const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

const queryClient = new QueryClient();

function App() {
  const location = useLocation();
  const hideFooter = (() => {
    const p = location.pathname || "";
    if (p.startsWith("/movie/")) return false;
    ``;
    const allowed = ["/", "/browse", "/watchlist", "/profile", "/search"];
    return !allowed.includes(p);
  })();

  return (
    <QueryClientProvider client={queryClient}>
      <NavBar />
      <main>
        <Routes>
          <Route path="/" element={<Homepage />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/movie/:id" element={<MovieDetails />} />
          <Route path="/watchlist" element={<Watchlist />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="*" element={<PageNotFound />} />
        </Routes>
      </main>
      {!hideFooter && <Footer />}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;
