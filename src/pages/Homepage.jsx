import React from "react";

import Hero from "../components/Hero";
import PopularMovies from "../components/PopularMovies";
import TopRatedMovies from "../components/TopRatedMovies";
import UpcomingMovies from "../components/UpcomingMovies";
import Recommendations from "../components/Recommendations";
import TrailersSpotlight from "../components/TrailersSpotlight";

function Homepage() {
  return (
    <>
      <Hero />
      <PopularMovies />
      <TopRatedMovies />
      <Recommendations />
      <TrailersSpotlight />
      <UpcomingMovies />
    </>
  );
}

export default Homepage;
