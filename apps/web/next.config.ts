import type { NextConfig } from "next";

/** Internal URL of the Express API. Server-only — never exposed to the browser. */
const API_URL = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // The shared package ships TypeScript source.
  transpilePackages: ["@rateflix/shared"],
  images: {
    remotePatterns: [
      new URL("https://image.tmdb.org/t/p/**"),
      new URL("https://res.cloudinary.com/**"),
      new URL("https://i.ytimg.com/vi/**"),
    ],
  },
  // The browser only ever talks to this origin: /api/* is proxied to Express,
  // so auth cookies stay first-party and no CORS is needed in production.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
