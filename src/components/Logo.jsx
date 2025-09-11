import React from "react";
import { Link } from "react-router-dom";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span role="img" className="text-3xl">
        🍿
      </span>
      <div className="leading-tight">
        <h1 className="text-2xl font-bold">RateFlix</h1>
        <p className="text-sm text-gray-400">Your movie reviewer</p>
      </div>
    </Link>
  );
}
