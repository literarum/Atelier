/** Правила, которые должны соблюдаться во всём проекте, а не в отдельном модуле. */
import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { moduleGraph, withOfflineList, withPreload } from "../../scripts/update-preload.mjs";

const ROOT = new URL("../../", import.meta.url);
const read = (path) => readFile(new URL(path, ROOT), "utf8");
const list = async (dir, ext) =>
  (await readdir(new URL(dir, ROOT), { recursive: true })).filter((f) => f.endsWith(ext)).map((f) => `${dir}/${f}`);
const LAYERS = ["core", "data", "services", "state", "components", "pages", "main.js"];
const layerOf = (file) => LAYERS.indexOf(file.split("/")[1]);

test("нижние слои не зависят от верхних, циклов нет, все модули используются", async () => {
  const graph = await moduleGraph();
  for (const [file, imports] of graph) {
    for (const next of imports) assert.ok(layerOf(next) <= layerOf(file), `${file} → ${next}`);
  }
  const visit = (file, path) => {
    assert.ok(!path.includes(file), `цикл: ${[...path, file].join(" → ")}`);
    graph.get(file).forEach((next) => visit(next, [...path, file]));
  };
  visit("src/main.js", []);
  const unused = (await list("src", ".js")).filter((f) => !graph.has(f) && !["src/file-guard.js", "src/theme-early.js", "src/boot.js"].includes(f));
  assert.deepEqual(unused, []);
});

test("файлы не разрастаются", async () => {
  for (const file of [...(await list("src", ".js")), ...(await list("assets/styles", ".css"))]) {
    const lines = (await read(file)).split("\n");
    assert.ok(lines.length <= 500, `${file}: ${lines.length} строк`);
    // Справка и досье — сплошной текст, перенос строк в нём ничего не упростит.
    // Стрелки элементов управления — картинки прямо в переменных темы.
    if (!file.endsWith("info-dialogs.js")) lines.forEach((line, i) => assert.ok(line.length <= 220 || line.includes('url("data:'), `${file}:${i + 1} слишком длинная`));
  }
});

test("innerHTML используется только в шаблонизаторе, eval и обработчиков в разметке нет", async () => {
  for (const file of await list("src", ".js")) {
    const source = await read(file);
    if (file !== "src/core/html.js") assert.doesNotMatch(source, /\.(innerHTML|outerHTML)|insertAdjacentHTML|document\.write/, file);
    assert.doesNotMatch(source, /\beval\(|new Function/, file);
  }
  const page = await read("index.html");
  assert.doesNotMatch(page, /\son\w+="|\sstyle="|<style|javascript:/);
  assert.match(page, /script-src 'self'; style-src 'self'/);
});

test("текст на холсте рисует только plan-text.js: дробный кегль Safari искажает", async () => {
  for (const file of await list("src", ".js")) {
    if (!file.endsWith("plan-text.js")) assert.doesNotMatch(await read(file), /\.(fillText|strokeText|measureText)\(|\.font = /, file);
  }
});

test("все локальные ссылки страницы существуют и относительны", async () => {
  const page = await read("index.html");
  const links = [...page.matchAll(/(?:href|src)="([^"#]+)(?:#[^"]*)?"/g)].map((m) => m[1]).filter((l) => !l.startsWith("https:"));
  assert.ok(links.length > 50);
  for (const link of new Set(links)) {
    assert.ok(!link.startsWith("/"), `абсолютный путь ${link} сломается в подпапке`);
    await access(new URL(link, ROOT));
  }
  for (const { src } of JSON.parse(await read("site.webmanifest")).icons) await access(new URL(src, ROOT));
});

test("каждая использованная иконка есть в спрайте", async () => {
  const ids = new Set([...(await read("assets/images/icons.svg")).matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]));
  const { CATALOG } = await import("../../src/data/catalog.js");
  const used = [...(await read("index.html")).matchAll(/icons\.svg#([\w-]+)/g)].map((m) => m[1]).concat(CATALOG.map((c) => c.icon ?? c.type));
  for (const file of await list("src", ".js")) used.push(...[...(await read(file)).matchAll(/(?:icon\(|(?:actionButton|iconAction|act)\("\w+", )"([\w-]+)"/g)].map((m) => m[1]));
  for (const name of new Set(used)) assert.ok(ids.has(name), `нет иконки ${name}`);
});

test("список modulepreload актуален (npm run preload)", async () => {
  const page = await read("index.html");
  assert.equal(await withPreload(page), page);
});

test("список файлов и версия для работы без сети актуальны (npm run preload)", async () => {
  const worker = await read("sw.js");
  assert.equal(await withOfflineList(worker, await read("index.html")), worker);
  const files = [...worker.matchAll(/^ {2}"([^"]+)": "[0-9a-f]{12}",$/gm)].map((m) => m[1]);
  assert.ok(files.length > 60, "список не должен быть пустым");
  for (const file of files.slice(1)) await access(new URL(file, ROOT));
});

test("список частей моделей соответствует каталогу", async () => {
  const { promisify } = await import("node:util");
  const { execFile } = await import("node:child_process");
  await promisify(execFile)(process.execPath, [new URL("../../scripts/build-slots.mjs", import.meta.url).pathname, "--check"]);
});

test("обычные значения настроек соответствуют моделям (npm run usual)", async () => {
  const { promisify } = await import("node:util");
  const { execFile } = await import("node:child_process");
  await promisify(execFile)(process.execPath, [new URL("../../scripts/build-usual.mjs", import.meta.url).pathname, "--check=60"]);
});

test("автономный файл для скачивания собран из этой версии (npm run release)", async () => {
  const [{ DOWNLOAD, VERSION }, former] = await Promise.all([import("../../src/data/release.js"), read("download/atelier8-standalone.html")]);
  const file = await read(DOWNLOAD);
  assert.ok(file.includes(`"${VERSION}"`), "в download/ лежит прежняя версия");
  assert.ok(file === former, "по прежнему адресу лежит другой файл");
});
