// Servidor estático local que imita o comportamento observado na Vercel para este site:
//  - /pasta e /pasta/ servem pasta/index.html com status 200, sem redirecionar (comportamento padrão da
//    Vercel sem "trailingSlash"; confirmado em produção em /catalogo em 16/12/2026);
//  - rota inexistente → 404 com o conteúdo de /404.html;
//  - cabeçalhos de vercel.json aplicados por expressão regular sobre "source" (emulação simplificada);
//  - caminhos listados em .vercelignore e arquivos ocultos não são servidos.
//  - com COMPRESS=1, comprime textos com brotli/gzip como a Vercel (para medir desempenho em condições parecidas).
// Uso: node server.mjs  (porta 4173, ou PORT=xxxx; COMPRESS=1 para comprimir)
import http from "node:http";
import zlib from "node:zlib";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const port = Number(process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".avif": "image/avif", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".mp4": "video/mp4", ".webm": "video/webm"
};
const vercel = JSON.parse(await readFile(path.join(root, "vercel.json"), "utf8"));
const rules = (vercel.headers || []).map((rule) => ({ re: new RegExp("^" + rule.source + "$"), headers: rule.headers }));
const ignored = (await readFile(path.join(root, ".vercelignore"), "utf8").catch(() => ""))
  .split("\n").map((line) => line.trim()).filter((line) => line && !line.startsWith("#"))
  .map((line) => line.replace(/^\/+|\/+$/g, ""));

async function isFile(file) { try { return (await stat(file)).isFile(); } catch { return false; } }
async function isDir(file) { try { return (await stat(file)).isDirectory(); } catch { return false; } }

async function resolve(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.some((part) => part.startsWith(".")) || (parts[0] && ignored.includes(parts[0]))) return null;
  const target = path.join(root, ...parts);
  if (!target.startsWith(root)) return null;
  if (pathname.endsWith("/")) return (await isFile(path.join(target, "index.html"))) ? path.join(target, "index.html") : null;
  if (await isFile(target)) return target;
  if ((await isDir(target)) && (await isFile(path.join(target, "index.html")))) return path.join(target, "index.html");
  return null;
}

http.createServer(async (req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname); } catch { res.writeHead(400).end(); return; }
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405, { Allow: "GET, HEAD" }).end(); return; }
  const headers = {};
  for (const rule of rules) if (rule.re.test(pathname)) for (const h of rule.headers) headers[h.key] = h.value;
  if (!Object.keys(headers).some((key) => key.toLowerCase() === "cache-control")) headers["Cache-Control"] = "public, max-age=0, must-revalidate";
  const file = await resolve(pathname);
  if (!file) {
    const body = await readFile(path.join(root, "404.html")).catch(() => Buffer.from("Not Found"));
    res.writeHead(404, { ...headers, "Content-Type": "text/html; charset=utf-8" });
    res.end(req.method === "HEAD" ? undefined : body);
    return;
  }
  let body = await readFile(file);
  const type = types[path.extname(file).toLowerCase()] || "application/octet-stream";
  if (process.env.COMPRESS && /^(text\/|application\/(json|xml)|image\/svg)/.test(type)) {
    const aceita = String(req.headers["accept-encoding"] || "");
    if (/\bbr\b/.test(aceita)) { body = zlib.brotliCompressSync(body); headers["Content-Encoding"] = "br"; }
    else if (/\bgzip\b/.test(aceita)) { body = zlib.gzipSync(body); headers["Content-Encoding"] = "gzip"; }
    headers["Vary"] = "Accept-Encoding";
  }
  res.writeHead(200, { ...headers, "Content-Type": type, "Content-Length": body.length });
  res.end(req.method === "HEAD" ? undefined : body);
}).listen(port, "127.0.0.1", () => console.log(`MDN Solutions local: http://127.0.0.1:${port}/`));
