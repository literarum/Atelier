/**
 * Перечисляет в index.html модули, нужные при запуске. Без списка браузер узнаёт о вложенных импортах по одному
 * уровню за запрос, и на медленной сети цепочка заметно задерживает запуск.
 */
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { CHANGES, RELEASED, VERSION } from "../src/data/release.js";

const ROOT = new URL("..", import.meta.url);
const BLOCK = /( *<!-- modulepreload:start[^\n]*\n)[\s\S]*?( *<!-- modulepreload:end -->)/;

const STATIC = /^(?:import|export)\b[^"';]*?from\s*"(\.[^"]+)"/gm;
const DYNAMIC = /\bimport\("(\.[^"]+)"\)/g;

/** Все модули, достижимые из точки входа, в порядке обхода. lazy — собирает ли граф отложенные части. */
export async function moduleGraph(entry = "src/main.js", { lazy = true } = {}) {
  const graph = new Map();
  const visit = async (file) => {
    if (graph.has(file)) return;
    graph.set(file, []);
    const source = await readFile(new URL(file, ROOT), "utf8");
    const imports = [STATIC, ...(lazy ? [DYNAMIC] : [])].flatMap((pattern) => [...source.matchAll(pattern)].map((m) => posix.join(dirname(file), m[1])));
    graph.set(file, imports);
    for (const next of imports) await visit(next);
  };
  await visit(entry);
  return graph;
}

export async function withPreload(page) {
  const eager = new Set((await moduleGraph("src/main.js", { lazy: false })).keys());
  // Крупный план для мастерских загружается вместе с ними: предзагрузка была бы лишней.
  const scene = await moduleGraph("src/components/scene/scene-module.js", { lazy: false });
  const files = [...(await moduleGraph()).keys()].slice(1).filter((file) => eager.has(file) || scene.has(file));
  // На телефоне открыт только план, поэтому 3D заранее загружает лишь широкий экран.
  const links = files.map((file) => `  <link rel="modulepreload" href="${file}"${eager.has(file) ? "" : ' media="(min-width: 700px)"'}>\n`).join("");
  return page.replace(BLOCK, `$1${links}$2`);
}

/** Всё, что нужно редактору без сети. Обложка для соцсетей, 404 и карта сайта в него не входят. */
export async function withOfflineList(worker, page) {
  const styles = [...page.matchAll(/href="(assets\/styles\/[^"]+)"/g)].map((m) => m[1]);
  const folders = await Promise.all(["assets/fonts", "assets/images", "assets/thumbs"].map(async (dir) => (await readdir(new URL(dir, ROOT))).map((f) => `${dir}/${f}`)));
  const assets = folders.flat().filter((file) => !/og-cover|\.txt$/.test(file));
  const files = ["./", "index.html", "site.webmanifest", "src/theme-early.js", "src/file-guard.js", "src/boot.js", ...styles, ...assets.sort(), ...(await moduleGraph()).keys()];
  const mark = (content) => createHash("sha256").update(content).digest("hex").slice(0, 12);
  const marks = {};
  for (const file of files) marks[file] = mark(["./", "index.html"].includes(file) ? page : await readFile(new URL(file, ROOT)));
  return worker
    .replace(/const VERSION = .*;/, `const VERSION = "${mark(JSON.stringify(marks))}";`)
    .replace(/const FILES = \{[^}]*\};/, `const FILES = {\n${files.map((file) => `  "${file}": "${marks[file]}",\n`).join("")}};`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [pageUrl, workerUrl] = [new URL("index.html", ROOT), new URL("sw.js", ROOT)];
  const page = await withPreload(await readFile(pageUrl, "utf8"));
  await writeFile(pageUrl, page);
  await writeFile(new URL("version.json", ROOT), `${JSON.stringify({ version: VERSION, date: RELEASED, changes: CHANGES[0][1] }, null, 2)}\n`);
  await writeFile(workerUrl, await withOfflineList(await readFile(workerUrl, "utf8"), page));
}
