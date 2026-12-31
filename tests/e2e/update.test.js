/** Обновление по-настоящему: на сайте лежит одна версия, потом выкладывается следующая. */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { BROWSER, addItem, inStudio, launch, openStudio, project, ready } from "./helpers.js";

const PROJECT = fileURLToPath(new URL("../..", import.meta.url));
const PARTS = ["index.html", "404.html", "sw.js", "version.json", "site.webmanifest", "package.json", "src", "assets", "vendor", "scripts"];
const run = promisify(execFile);
const NEXT = "99.1.0";
const SKIP = BROWSER === "webkit" && "Playwright не управляет сервис-воркером в WebKit";
let env;
let next;

before(async () => {
  env = await launch();
  next = await mkdtemp(join(tmpdir(), "atelier-next-"));
  const own = new Set(await readdir(PROJECT));
  await Promise.all(PARTS.filter((part) => own.has(part)).map((part) => cp(join(PROJECT, part), join(next, part), { recursive: true })));
  // Следующая версия выпускается тем же сценарием, что и настоящая.
  const release = join(next, "src/data/release.js");
  await writeFile(release, (await readFile(release, "utf8")).replace(/VERSION = "[^"]+"/, `VERSION = "${NEXT}"`));
  await run(process.execPath, [join(next, "scripts/update-preload.mjs")]);
});
after(async () => {
  await env?.close();
  if (next) await rm(next, { recursive: true, force: true });
});

/** Открывает прежнюю версию и ждёт, пока она начнёт работать из собственного хранилища. */
async function installed() {
  env.server.root = PROJECT;
  const page = await openStudio(env);
  await page.goto(`${env.url}?offline`);
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 60000 });
  await page.reload();
  await ready(page);
  await inStudio(page, (studio) => studio.loader.finish({ skipped: true }));
  return page;
}
const button = (page, name) => page.locator(`#dialogBody [data-act="${name}"], dialog[open] [data-act="${name}"]`).first();
const version = (page) => page.evaluate(async () => (await import(new URL("src/data/release.js", document.baseURI).href)).VERSION);

test("новая версия находится, скачивает только изменившееся и включается по кнопке, проект на месте", { skip: SKIP }, async () => {
  const page = await installed();
  const old = await version(page);
  assert.notEqual(old, NEXT);
  await addItem(page, "sofa");
  const count = (await project(page)).objects.length;
  env.server.root = next;
  env.server.served.length = 0;
  await inStudio(page, (studio) => studio.updates.open());
  // Браузер мог найти обновление сам: тогда кнопки «Проверить» уже нет.
  await Promise.any([button(page, "check").click({ timeout: 60000 }), button(page, "apply").waitFor({ timeout: 60000 })]);
  await button(page, "apply").waitFor({ timeout: 60000 });
  // Пока человек не согласился, работает прежняя версия целиком.
  assert.equal(await version(page), old);
  const fetched = new Set(env.server.served.filter((path) => !["sw.js", "version.json"].includes(path)));
  assert.ok(fetched.has("src/data/release.js"));
  assert.ok(fetched.size <= 6, `скачано лишнее: ${[...fetched].join(", ")}`);
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), button(page, "apply").click()]);
  await ready(page);
  assert.equal(await version(page), NEXT);
  assert.equal((await project(page)).objects.length, count);
  const stores = await page.evaluate(async () => (await caches.keys()).filter((key) => key.startsWith("atelier8-")).length);
  assert.equal(stores, 1);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("новая версия, найденная при открытии страницы, включается сама", { skip: SKIP }, async () => {
  const page = await installed();
  assert.notEqual(await version(page), NEXT);
  env.server.root = next;
  await page.reload();
  await page.waitForFunction(async (wanted) => (await import(new URL("src/data/release.js", document.baseURI).href)).VERSION === wanted, NEXT, { timeout: 60000 });
  await page.getByText(`Atelier обновлён до версии ${NEXT}`).first().waitFor({ timeout: 60000 });
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("оборванная загрузка обновления не ломает прежнюю версию, без сети файлы не стираются", { skip: SKIP }, async () => {
  const page = await installed();
  const old = await version(page);
  env.server.root = next;
  const release = join(next, "src/data/release.js");
  const content = await readFile(release);
  await rm(release);
  await inStudio(page, (studio) => studio.updates.check());
  await page.waitForFunction(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    return !registration.installing && !registration.waiting;
  });
  await page.waitForFunction(async () => (await caches.keys()).filter((key) => key.startsWith("atelier8-")).length === 1);
  const stuck = await inStudio(page, async (studio) => {
    await new Promise((done) => setTimeout(done, 1000));
    return studio.updates.state.name;
  });
  assert.equal(stuck, "offline", "окно не должно вечно показывать загрузку");
  await page.reload();
  await ready(page);
  assert.equal(await version(page), old);
  // Сначала обрыв, потом файл: иначе браузер успел бы сам дозагрузить исправленное обновление.
  env.server.offline = true;
  await writeFile(release, content);
  try {
    await inStudio(page, (studio) => studio.updates.open());
    await button(page, "repair").click();
    await page.getByText(/Проверить не удалось/).waitFor();
    assert.ok(await page.evaluate(async () => (await caches.keys()).some((key) => key.startsWith("atelier8-"))));
  } finally {
    env.server.offline = false;
    await page.context().close();
  }
});

test("автономный файл с диска узнаёт о новой версии на сайте и даёт её скачать", async () => {
  const context = await env.browser.newContext({ acceptDownloads: true, locale: "ru-RU", reducedMotion: "reduce" });
  const page = await context.newPage();
  // Как и в остальных сценариях: без видеокарты полное качество занимает процессор на десятки секунд.
  await page.addInitScript(() => (localStorage.atelier8_preferences_v1 ??= JSON.stringify({ quality: "low" })));
  page.setDefaultTimeout(90000);
  const problems = [];
  page.on("pageerror", (error) => problems.push(error.message));
  // GitHub Pages разрешает чтение с любого адреса; здесь его ответ повторяется.
  const open = { "access-control-allow-origin": "*" };
  await context.route("https://literarum.github.io/**", (route) => (route.request().url().endsWith("version.json")
    ? route.fulfill({ headers: open, json: { version: NEXT, date: "2027-01-01", changes: ["Новинка с сайта"] } })
    : route.fulfill({ headers: open, contentType: "text/html", body: "<!doctype html>" })));
  await page.goto(pathToFileURL(join(PROJECT, "download/atelier8-standalone.html")).href);
  await ready(page);
  // Модули внутри файла снаружи не видны, поэтому дальше — только то, что делает человек.
  await page.getByRole("button", { name: "Открыть пример" }).click({ timeout: 90000 });
  await page.locator('[data-command="updates"]').first().evaluate((el) => el.click());
  await button(page, "check").click();
  await page.getByText("Новинка с сайта").waitFor();
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 90000 }), button(page, "download").click()]);
  assert.match(file.suggestedFilename(), /^atelier-standalone\.html$/);
  assert.deepEqual(problems, []);
  await context.close();
});
