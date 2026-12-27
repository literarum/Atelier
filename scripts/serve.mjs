/**
 * Локальный статический сервер, повторяющий GitHub Pages: сайт живёт в подпапке, а на неизвестный
 * адрес отдаётся 404.html. Запуск: node scripts/serve.mjs [порт] [папка]
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PREFIX = "/Atelier/";
const PROJECT = fileURLToPath(new URL("..", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".xml": "application/xml", ".txt": "text/plain",
};

export function serve(port = 0, root = PROJECT) {
  const site = { offline: false, root, served: [] };
  const server = createServer(async (request, response) => {
    // Тесты режима без сети обрывают соединения, не останавливая сервер.
    if (site.offline) {
      request.socket.destroy();
      return;
    }
    const send = (status, type, body) => response.writeHead(status, { "content-type": type }).end(body);
    try {
      const { pathname } = new URL(request.url, "http://localhost");
      if (!pathname.startsWith(PREFIX)) throw new Error("вне сайта");
      site.served.push(pathname.slice(PREFIX.length));
      const path = decodeURIComponent(pathname.slice(PREFIX.length)) || "index.html";
      // normalize("/" + …) не даёт выйти выше корня через «..».
      const file = join(site.root, normalize(`/${path}`));
      send(200, TYPES[extname(file)] ?? "application/octet-stream", await readFile(file));
    } catch {
      send(404, TYPES[".html"], await readFile(join(site.root, "404.html")).catch(() => "404"));
    }
  });
  return new Promise((done) => {
    server.listen(port, "127.0.0.1", () => done(Object.assign(site, { url: `http://localhost:${server.address().port}${PREFIX}`, close: () => server.close() })));
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { url } = await serve(Number(process.argv[2]) || 8080, process.argv[3] ? resolve(process.argv[3]) : PROJECT);
  console.log(`Откройте ${url}`);
}
