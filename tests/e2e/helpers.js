/** Общее для сценариев: сервер, браузер, частые действия и сбор ошибок страницы. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import * as playwright from "playwright";
import { CATALOG_MAP } from "../../src/data/catalog.js";
import { INITIAL } from "../../src/data/initial-project.js";
import { normalizeProject } from "../../src/services/validation.js";
import { serve } from "../../scripts/serve.mjs";

/** BROWSER=firefox или webkit запускает те же сценарии в другом движке. */
export const BROWSER = process.env.BROWSER || "chromium";
/** Настоящие касания можно подать только через отладочный протокол Chromium. */
export const NO_TOUCH = BROWSER !== "chromium" && "касания подаются только в Chromium";
export const KEY = "atelier8_project_reference_v4";

/** Советы видеодрайвера и браузеров о скорости и точности и сообщение о контексте, который освобождён намеренно, — не ошибки страницы. */
const GPU_NOTES = /GL Driver|incurring lazy init|Depth texture comparison requests|no further warnings will be reported|bounce tracker|preloaded (using|with) link preload (but|was) not used within a few seconds|WebGL context was lost/;

/** Поднимает сервер и браузер на время одного файла тестов. */
export async function launch() {
  const server = await serve();
  const options = {
    chromium: { args: ["--enable-unsafe-swiftshader"] },
    // Без окна Firefox под Linux не создаёт WebGL, поэтому на GitHub он идёт через xvfb-run.
    firefox: { headless: !process.env.DISPLAY, firefoxUserPrefs: { "webgl.force-enabled": true } },
  }[BROWSER];
  const browser = await playwright[BROWSER].launch(options);
  return {
    server,
    url: server.url,
    browser,
    async close() {
      await browser.close();
      server.close();
    },
  };
}

/** Подпись масштаба появляется после первой отрисовки плана. */
export const ready = (page) =>
  page.waitForFunction(() => document.querySelector("#planScale")?.textContent || document.querySelector("#startupError:not([hidden])"));

/** Выполняет проверки по нескольку сразу и сообщает обо всех нарушениях, а не только о первом. */
export async function pool(checks) {
  // Из нескольких окон сразу Firefox часть считает скрытыми и не выдаёт им кадры: страница ждёт бесконечно.
  const size = BROWSER === "firefox" ? 1 : 4;
  const queue = [...checks];
  const failures = [];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) await queue.shift()().catch((error) => failures.push(error.message));
  }));
  if (failures.length) throw new Error(failures.join("\n\n"));
}

/** Открывает редактор и собирает ошибки страницы: любой тест вправе потребовать, чтобы их не было. */
export async function openStudio({ browser, url }, { width = 1440, height = 900, touch = false, init, welcomed = true, fresh = false, quality = "simple", loading = false, ...context } = {}) {
  const page = await (await browser.newContext({
    viewport: { width, height }, hasTouch: touch, ...(BROWSER !== "firefox" && { isMobile: touch }), acceptDownloads: true, locale: "ru-RU", reducedMotion: "reduce", ...context,
  })).newPage();
  // Без видеокарты настоящее 3D рисует процессор, и страница отвечает заметно медленнее.
  page.setDefaultTimeout(BROWSER === "chromium" && quality === "simple" ? 30000 : 180000);
  page.problems = [];
  page.on("pageerror", (error) => page.problems.push(error.stack || String(error)));
  page.on("console", (message) => {
    if (message.type() === "error" || (message.type() === "warning" && !GPU_NOTES.test(message.text()))) page.problems.push(message.text());
  });
  // Запрос, который прервала сама перезагрузка страницы, — не ошибка. Недоступный файл и ответ 404 сюда не подпадают.
  page.on("requestfailed", (request) => {
    const reason = request.failure()?.errorText ?? "";
    if (!/abort|cancel/i.test(reason)) page.problems.push(`не загружен ${request.url()}: ${reason}`);
  });
  // Знакомство показывается один раз; в остальных тестах оно закрывало бы экран.
  // Без видеокарты настоящий 3D-кадр занимает процессор целиком, поэтому он включён только там, где проверяется.
  await page.addInitScript((preferences) => {
    try {
      localStorage.atelier8_preferences_v1 ??= JSON.stringify(preferences);
    } catch { /* сценарий без хранилища */ }
  }, { quality, ...(welcomed && { welcomed }) });
  // Приложение открывается пустым. Сценариям нужна квартира, поэтому они начинают с сохранённой; fresh — глазами нового человека.
  if (!fresh) await page.addInitScript(([key, value]) => {
    try {
      localStorage[key] ??= value;
    } catch { /* сценарий без хранилища */ }
  }, [KEY, JSON.stringify(normalizeProject(structuredClone(INITIAL)))]);
  if (init) await page.addInitScript(init.script, init.arg);
  await page.goto(url);
  await ready(page);
  // Экран загрузки ждёт полного света в 3D: сценарии, которым это не нужно, входят раньше, как и человек по кнопке.
  if (!loading) await skipLoader(page);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

export const skipLoader = (page) => page.evaluate(() => import(new URL("src/main.js", document.baseURI)).then(({ studio }) => {
  studio?.loader.finish({ skipped: true });
  if (studio) document.getElementById("boot").hidden = true;
}));

/** Доступ к состоянию через импорт модуля, а не через глобальную переменную. Строка, а не eval: его запрещает CSP. */
export const inStudio = (page, fn, arg = null) =>
  page.evaluate(`import(new URL("src/main.js", document.baseURI)).then(({ studio }) => (${fn})(studio, ${JSON.stringify(arg)}))`);

/** Точка плана в метрах → координаты экрана. */
export const planPoint = (page, x, y) =>
  inStudio(page, ({ plan }, [px, py]) => {
    const box = plan.canvas.getBoundingClientRect();
    const { ox, oy, scale } = plan.camera;
    return { x: box.left + ox + px * scale, y: box.top + oy + py * scale };
  }, [x, y]);

/** 3D загружается отложенно, поэтому тесты дожидаются его явно. */
export const loadScene = (page) => inStudio(page, async (studio) => { await studio.sceneHost.load();
  while (studio.scene.stale || document.querySelector("#sceneLoader").dataset.state === "loading") await new Promise((done) => requestAnimationFrame(done));
});

export const project = (page) => inStudio(page, ({ store }) => store.committed);
export const selection = (page) => inStudio(page, ({ store }) => store.selection);

/** Сценарий с чистой консолью. expected — предупреждение, которое приложение само пишет о штатно обработанном сбое. */
export const scenarios = (env) => (name, { expected, skip = false, ...options }, run) =>
  test(name, { skip }, async () => {
    const page = await openStudio(env(), options);
    try {
      await run(page);
      assert.deepEqual(page.problems.filter((text) => !expected?.test(text)), [], "в консоли не должно быть ошибок");
    } finally {
      await page.context().close();
    }
  });
export const clickPlan = async (page, x, y, options) => {
  const p = await planPoint(page, x, y);
  await page.mouse.click(p.x, p.y, options);
};
export const dragPlan = async (page, from, to) => {
  const [a, b] = [await planPoint(page, ...from), await planPoint(page, ...to)];
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await page.mouse.up();
};
export const run = (page, command) => inStudio(page, (studio, name) => studio.commands.run(name), command);
export const act = (page, name) => page.locator(`dialog[open] [data-act="${name}"]`);
export const download = async (page, action) => {
  const [file] = await Promise.all([page.waitForEvent("download"), action()]);
  return { name: file.suggestedFilename(), body: await readFile(await file.path()) };
};
/** Добавляет предмет так же, как человек: находит его в каталоге поиском и нажимает карточку. */
export async function addItem(page, type) {
  const search = page.locator("#catalogSearch");
  await search.fill(CATALOG_MAP.get(type).name);
  await page.locator(`.card__main[data-type="${type}"]`).click();
  await search.fill("");
}
/** Выбирает материал в открытой строке: раздел находится поиском, поверхность — по id. */
export async function pickMaterial(page, row, query, id) {
  await row.click();
  await page.locator("#picker [data-pick=search]").fill(query);
  await page.locator(`#picker .surface[data-id="${id}"]`).click();
  await page.locator("#pickerConfirm").click();
  await page.locator("#picker").waitFor({ state: "hidden" });
}
export const toast = (page) => page.locator("#toastText").textContent();
/** Пустой проект — чистое поле для сценариев черчения. */
export const emptyProject = async (page) => {
  await run(page, "newProject");
  await page.locator('#dialog [data-id="blank"]').click();
};
