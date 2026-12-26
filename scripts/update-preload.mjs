/**
 * Перечисляет все модули в index.html. Без списка браузер узнаёт о вложенных импортах по одному
 * уровню за запрос, и на медленной сети цепочка заметно задерживает запуск.
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, posix } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = new URL("..", import.meta.url);
const BLOCK = /( *<!-- modulepreload:start[^\n]*\n)[\s\S]*?( *<!-- modulepreload:end -->)/;

/** Все модули, достижимые из точки входа, в порядке обхода. */
export async function moduleGraph(entry = "src/main.js") {
  const graph = new Map();
  const visit = async (file) => {
    if (graph.has(file)) return;
    graph.set(file, []);
    const source = await readFile(new URL(file, ROOT), "utf8");
    const imports = [...source.matchAll(/^(?:import|export)\b[^"';]*?from\s*"(\.[^"]+)"/gm)].map((m) => posix.join(dirname(file), m[1]));
    graph.set(file, imports);
    for (const next of imports) await visit(next);
  };
  await visit(entry);
  return graph;
}

export async function withPreload(page) {
  const files = [...(await moduleGraph()).keys()].slice(1);
  const links = files.map((file) => `  <link rel="modulepreload" href="${file}">\n`).join("");
  return page.replace(BLOCK, `$1${links}$2`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const page = new URL("index.html", ROOT);
  await writeFile(page, await withPreload(await readFile(page, "utf8")));
}
