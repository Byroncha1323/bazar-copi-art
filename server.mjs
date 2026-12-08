import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { GET as authGet, POST as authPost, PUT as authPut, DELETE as authDelete } from "./api/auth.js";
import { GET as dbGet, POST as dbPost } from "./api/db.js";
import { GET as waGet, POST as waPost } from "./api/whatsapp.js";

const PORT = Number(process.env.PORT) || 3000;
const ROOT = process.cwd();

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; frame-src https://challenges.cloudflare.com https://www.google.com https://maps.google.com; connect-src 'self' https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
};

const BLOCKED_STATIC_PREFIXES = ["/data/", "/api/", "/.git", "/.env"];
const BLOCKED_STATIC_FILES = new Set([
  "/server.mjs",
  "/package.json",
  "/package-lock.json",
  "/README.md",
  "/vercel.json",
]);

const API_MAP = {
  "/api/auth": { GET: authGet, POST: authPost, PUT: authPut, DELETE: authDelete },
  "/api/db": { GET: dbGet, POST: dbPost },
  "/api/whatsapp": { GET: waGet, POST: waPost },
};

async function toWebRequest(req) {
  const url = `http://${req.headers.host || "localhost:" + PORT}${req.url}`;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = chunks.length > 0 ? Buffer.concat(chunks) : undefined;
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
  }
  return new Request(url, {
    method: req.method,
    headers,
    body: req.method === "GET" || req.method === "HEAD" ? undefined : body,
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = reqUrl.pathname;

    if (API_MAP[pathname]) {
      const handler = API_MAP[pathname][req.method];
      if (!handler) {
        res.writeHead(405, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "Method Not Allowed" }));
        return;
      }
      const webReq = await toWebRequest(req);
      const webRes = await handler(webReq);
      const outHeaders = { ...SECURITY_HEADERS, "Cache-Control": "no-store" };
      webRes.headers.forEach((v, k) => {
        outHeaders[k] = v;
      });
      res.writeHead(webRes.status, outHeaders);
      const buf = Buffer.from(await webRes.arrayBuffer());
      res.end(buf);
      return;
    }

    if (pathname === "/_vercel/insights/script.js") {
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        "Content-Type": "application/javascript; charset=utf-8",
      });
      res.end("// Vercel Analytics active in production\n");
      return;
    }

    let safePath = pathname === "/" ? "/index.html" : pathname;
    if (safePath === "/admin") safePath = "/admin.html";
    if (safePath === "/privacidad") safePath = "/privacidad.html";
    if (safePath === "/terminos") safePath = "/terminos.html";
    const lowerPath = safePath.toLowerCase();
    if (
      BLOCKED_STATIC_PREFIXES.some((prefix) => lowerPath.startsWith(prefix)) ||
      BLOCKED_STATIC_FILES.has(safePath) ||
      lowerPath.endsWith(".xlsx")
    ) {
      res.writeHead(403, SECURITY_HEADERS);
      res.end("Forbidden");
      return;
    }

    const resolved = path.resolve(ROOT, "." + safePath);
    if (resolved !== ROOT && !resolved.startsWith(ROOT + path.sep)) {
      res.writeHead(403, SECURITY_HEADERS);
      res.end("Forbidden");
      return;
    }

    const fileData = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    });
    res.end(fileData);
  } catch (err) {
    if (err.code === "ENOENT") {
      try {
        const notFoundHtml = await fs.readFile(path.join(ROOT, "404.html"));
        res.writeHead(404, {
          ...SECURITY_HEADERS,
          "Content-Type": "text/html; charset=utf-8",
        });
        res.end(notFoundHtml);
      } catch {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not Found");
      }
      return;
    }
    console.error(err);
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Internal Server Error");
  }
});

server.listen(PORT, () => {
  console.log(`Bazar Copi Art servidor local activo en http://localhost:${PORT}`);
});
