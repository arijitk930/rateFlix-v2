/* eslint-env node */
/* global process */

export default async function handler(req, res) {
  try {
    // Resolve sub-path from query or URL
    let subPath = (req.query && req.query.path) || "";
    if (Array.isArray(subPath)) subPath = subPath.join("/");
    if (!subPath) {
      const afterPrefix = req.url.replace(/^\/api\/tmdb\/?/, "").split("?")[0];
      subPath = afterPrefix || "";
    }

    const upstream = new URL(`https://api.themoviedb.org/3/${subPath}`);

    // Copy non-path query params
    for (const [key, value] of Object.entries(req.query || {})) {
      if (key === "path") continue;
      if (Array.isArray(value))
        value.forEach((v) => upstream.searchParams.append(key, v));
      else if (value !== undefined) upstream.searchParams.set(key, value);
    }

    // Inject server key if missing
    const serverKey =
      typeof process !== "undefined" && process.env
        ? process.env.TMDB_API_KEY
        : undefined;
    if (!upstream.searchParams.has("api_key") && serverKey) {
      upstream.searchParams.set("api_key", serverKey);
    }

    if (req.method === "HEAD") {
      res.status(200);
      res.setHeader("content-type", "application/json");
      res.end("{}\n");
      return;
    }

    const upstreamRes = await fetch(upstream.toString(), {
      method: req.method,
      headers: { Accept: "application/json" },
    });

    res.status(upstreamRes.status);
    res.setHeader(
      "content-type",
      upstreamRes.headers.get("content-type") || "application/json"
    );
    res.setHeader(
      "cache-control",
      upstreamRes.headers.get("cache-control") || "public, max-age=60"
    );

    const ab = await upstreamRes.arrayBuffer();
    res.send(Buffer.from(ab));
  } catch (err) {
    res.status(500).json({
      message: "Proxy error",
      error: String(err && err.message ? err.message : err),
    });
  }
}
