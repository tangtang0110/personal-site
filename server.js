// Zero-dependency static server. Altare (and any Node host) runs `node server.js`
// and routes traffic to whatever listens on $PORT.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 3000;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

const CACHE = {
  ".html": "public, max-age=60",
  ".css": "public, max-age=3600",
  ".js": "public, max-age=3600",
  ".svg": "public, max-age=86400",
  ".png": "public, max-age=86400",
  ".jpg": "public, max-age=86400",
  ".webp": "public, max-age=86400",
  ".woff2": "public, max-age=31536000, immutable",
};

// Resolve a URL path inside the project root, refusing traversal.
function resolve(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;

  const rel = normalize(decoded).replace(/^([/\\])+/, "");
  if (rel.startsWith("..") || rel.split(sep).includes("..")) return null;

  const target = rel === "" || rel.endsWith(sep) ? join(rel, "index.html") : rel;
  return join(root, target);
}

async function send(res, filePath, status = 200) {
  const body = await readFile(filePath);
  const ext = extname(filePath).toLowerCase();
  const immutable = ext === ".woff2";

  res.writeHead(status, {
    "content-type": TYPES[ext] ?? "application/octet-stream",
    "content-length": body.length,
    "cache-control": immutable
      ? CACHE[ext]
      : status === 404
        ? "no-store"
        : (CACHE[ext] ?? "public, max-age=300"),
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  });

  if (res.req.method === "HEAD") {
    res.end();
  } else {
    res.end(body);
  }
}

const server = createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, {
      allow: "GET, HEAD",
      "content-type": "text/plain; charset=utf-8",
    });
    res.end("Method Not Allowed");
    return;
  }

  const pathname = new URL(req.url, "http://localhost").pathname;

  if (pathname === "/health") {
    res.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
    res.end("ok");
    return;
  }

  const filePath = resolve(pathname);
  if (!filePath) {
    res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  try {
    await send(res, filePath);
  } catch (err) {
    if (err.code === "ENOENT" || err.code === "EISDIR") {
      try {
        await send(res, join(root, "index.html"), 404);
      } catch {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        res.end("Not Found");
      }
      return;
    }
    console.error(err);
    res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    res.end("Internal Server Error");
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`listening on http://0.0.0.0:${port}`);
});
