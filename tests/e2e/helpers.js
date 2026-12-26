import { chromium } from "playwright";
import { serve } from "../../scripts/serve.mjs";

export const KEY = "atelier8_project_reference_v4";

/** Поднимает сервер и браузер на время одного файла тестов. */
export async function launch() {
  const server = await serve();
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  return {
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
export async function pool(checks, size = 4) {
  const queue = [...checks];
  const failures = [];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) await queue.shift()().catch((error) => failures.push(error.message));
  }));
  if (failures.length) throw new Error(failures.join("\n\n"));
}

/** Открывает редактор и собирает ошибки страницы: любой тест вправе потребовать, чтобы их не было. */
export async function openStudio({ browser, url }, { width = 1440, height = 900, touch = false, init, ...context } = {}) {
  const page = await (await browser.newContext({
    viewport: { width, height }, hasTouch: touch, isMobile: touch, acceptDownloads: true, locale: "ru-RU", ...context,
  })).newPage();
  page.problems = [];
  page.on("pageerror", (error) => page.problems.push(error.stack));
  page.on("console", (message) => {
    if (message.type() === "error" || (message.type() === "warning" && !message.text().includes("GL Driver"))) page.problems.push(message.text());
  });
  page.on("requestfailed", (request) => page.problems.push(`не загружен ${request.url()}`));
  if (init) await page.addInitScript(init.script, init.arg);
  await page.goto(url);
  await ready(page);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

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

export const project = (page) => inStudio(page, ({ store }) => store.committed);
export const selection = (page) => inStudio(page, ({ store }) => store.selection);
