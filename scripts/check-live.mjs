/**
 * Сверяет опубликованный сайт с репозиторием: список файлов, номер версии и отпечаток каждого файла.
 * Pages выкладывает сайт с задержкой и держит старые ответы до десяти минут, поэтому проверка терпеливая.
 *   node scripts/check-live.mjs https://literarum.github.io/Atelier/ [минут ожидания]
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const [site, minutes = "20"] = process.argv.slice(2);
const AT_ONCE = 12;
const PAUSE_MS = 20_000;
const mark = (content) => createHash("sha256").update(content).digest("hex").slice(0, 12);
/** Добавка к адресу обходит промежуточный кэш: нужен ответ самого хранилища. */
const load = async (file) => {
  const response = await fetch(`${new URL(file, site)}?check=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) throw Error(`${file}: ответ ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
};

const worker = await readFile("sw.js", "utf8");
const list = JSON.parse(worker.match(/const FILES = (\{[^}]*\});/)[1].replace(/,\s*\}$/, "}"));
const extra = ["sw.js", "version.json", "404.html", "download/atelier-standalone.html", "download/atelier8-standalone.html"];
const expected = new Map([...Object.entries(list), ...(await Promise.all(extra.map(async (file) => [file, mark(await readFile(file))])))]);

async function stale() {
  // Пока не обновился список, остальные файлы сравнивать рано.
  if (mark(await load("sw.js")) !== expected.get("sw.js")) return ["sw.js"];
  const queue = [...expected];
  const wrong = [];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (queue.length) {
      const [file, wanted] = queue.shift();
      const found = await load(file).then(mark, (error) => error.message);
      if (found !== wanted) wrong.push(file);
    }
  }));
  return wrong;
}

const deadline = Date.now() + Number(minutes) * 60_000;
for (;;) {
  const wrong = await stale().catch((error) => [error.message]);
  if (!wrong.length) {
    const { version } = JSON.parse(await load("version.json"));
    console.log(`На сайте версия ${version}: совпали все ${expected.size} файлов.`);
    break;
  }
  console.log(`${new Date().toISOString()} отличается файлов: ${wrong.length} (${wrong.slice(0, 5).join(", ")})`);
  if (Date.now() > deadline) {
    console.error("Сайт так и не обновился до версии из репозитория.");
    process.exit(1);
  }
  await new Promise((done) => setTimeout(done, PAUSE_MS));
}
