import type { MetadataRoute } from "next";
import { getMovieList } from "@/lib/data/catalog";
import { SITE_URL } from "@/lib/env";

/** Static pages plus the films people are most likely to search for. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lists = await Promise.all(
    (["popular", "top_rated", "trending"] as const).map((kind) =>
      getMovieList(kind).catch(() => null),
    ),
  );
  const ids = [...new Set(lists.flatMap((l) => l?.results.map((m) => m.id) ?? []))];
  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/browse`, changeFrequency: "daily", priority: 0.8 },
    ...ids.map((id) => ({
      url: `${SITE_URL}/movie/${id}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
