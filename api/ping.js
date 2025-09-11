/* eslint-env node */

export default async function handler(req, res) {
  if (req.method === "HEAD") {
    res.status(200);
    res.setHeader("content-type", "application/json");
    res.end("{}\n");
    return;
  }
  res.setHeader("content-type", "application/json");
  res.status(200).end('{"status":"ok"}\n');
}
