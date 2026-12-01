// Zero-dependency static server. Altare (and any Node host) runs `node server.js`
// and routes traffic to whatever listens on $PORT.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep, dirname, isAbsolute } from "node:path";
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

// Map a URL path to a file inside the project root, refusing traversal.
// Returns null when the path is malformed or escapes the root.
function toFilePath(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;

  const trailingSlash = decoded.endsWith("/");
  // Normalise first, then verify: checking for ".." before normalisation misses
  // inputs like "/../etc/passwd", where the segments are resolved away.
  const rel = normalize(decoded).replace(/^([/\\])+/, "");

  if (rel === "." || rel === sep || rel === "") {
    return join(root, "index.html");
  }
  if (rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
    return null;
  }

  const target = join(root, rel);
  // Belt-and-braces: the resolved path must still sit inside the root.
  if (target !== root && !target.startsWith(root + sep)) return null;

  return trailingSlash ? join(target, "index.html") : target;
}

function headersFor(filePath, status) {
  const ext = extname(filePath).toLowerCase();
  const base = {
    "content-type": TYPES[ext] ?? "application/octet-stream",
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  };

  if (status !== 200) {
    return { ...base, "cache-control": "no-store" };
  }
  return { ...base, "cache-control": CACHE[ext] ?? "public, max-age=300" };
}

async function respondWithFile(req, res, filePath, status = 200) {
  const body = await readFile(filePath);
  const headers = headersFor(filePath, status);
  headers["content-length"] = String(body.length);

  res.writeHead(status, headers);
  res.end(req.method === "HEAD" ? undefined : body);
}

// Send index.html as the 404 body so unknown routes still land on the site.
async function notFound(req, res) {
  try {
    await respondWithFile(req, res, join(root, "index.html"), 404);
  } catch {
    res.writeHead(404, {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    });
    res.end("Not Found");
  }
}

const server = createServer(async (req, res) => {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, {
        allow: "GET, HEAD",
        "content-type": "text/plain; charset=utf-8",
      });
      res.end("Method Not Allowed");
      return;
    }

    const { pathname } = new URL(req.url, "http://localhost");

    if (pathname === "/health") {
      res.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
      res.end("ok");
      return;
    }

    const filePath = toFilePath(pathname);
    if (!filePath) {
      res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
      res.end("Bad Request");
      return;
    }

    // Serve regular files only; directories fall through to the 404 page.
    const info = await stat(filePath).catch(() => null);
    if (!info || !info.isFile()) {
      await notFound(req, res);
      return;
    }

    await respondWithFile(req, res, filePath);
  } catch (err) {
    if (err.code === "ENOENT" || err.code === "EISDIR") {
      await notFound(req, res);
      return;
    }
    console.error(err);
    if (!res.headersSent) {
      res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    }
    res.end("Internal Server Error");
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`listening on http://0.0.0.0:${port}`);
});
