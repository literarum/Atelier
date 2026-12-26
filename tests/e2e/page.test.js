/** Доступность, адаптивность, движение и метаданные страницы. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { buildStandalone } from "../../scripts/build-standalone.mjs";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { launch, openStudio, pool, ready } from "./helpers.js";

const AXE = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const SIZES = [[280, 653], [320, 568], [375, 667], [428, 926], [667, 375], [768, 1024], [1024, 768], [1240, 800], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440]];
let env;
before(async () => (env = await launch()));
after(() => env.close());

/** Состояния, в которых интерфейс проверяется целиком. */
const STATES = {
  обзор: async () => {},
  "выбран предмет": (page) => select(page, "object"),
  "выбран проём": (page) => select(page, "opening"),
  "выбрано помещение": (page) => select(page, "room"),
  каталог: (page) => openLibrary(page),
  слои: async (page) => {
    await openLibrary(page);
    await page.getByRole("tab", { name: "Слои" }).click();
  },
  проект: async (page) => {
    await openLibrary(page);
    await page.getByRole("tab", { name: "Проект" }).click();
  },
  справка: (page) => page.locator('[data-command="help"]').click(),
  форма: async (page) => {
    if (await page.locator("#inspectorToggle").isVisible()) await page.locator("#inspectorToggle").click();
    await page.getByRole("button", { name: "Помещение по размерам" }).click();
  },
};
async function select(page, kind) {
  if (await page.locator("#inspectorToggle").isVisible()) await page.locator("#inspectorToggle").click();
  await page.locator(`#inspectorBody [data-kind="${kind}"]`).first().click();
}
async function openLibrary(page) {
  if (await page.locator("#libraryToggle").isVisible()) await page.locator("#libraryToggle").click();
}
const everyState = (sizes, check) =>
  sizes.flatMap(([width, height]) => Object.entries(STATES).map(([name, prepare]) => () => check(width, height, name, prepare)));
const settle = (page) => page.waitForTimeout(450);

test("axe не находит нарушений WCAG 2.2 A/AA ни в одном состоянии", async () => {
  await pool(everyState([[320, 568], [768, 1024], [1440, 900]], async (width, height, name, prepare) => {
    const page = await openStudio(env, { width, height, touch: width < 900 });
    await prepare(page);
    await settle(page);
    await page.evaluate(AXE);
    const violations = await page.evaluate(async () => {
      const { violations: found } = await axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] });
      return found.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`);
    });
    assert.deepEqual(violations, [], `${width}px, ${name}`);
    assert.deepEqual(page.problems, [], `${width}px, ${name}`);
    await page.context().close();
  }));
});

test("нет горизонтальной прокрутки, обрезанных и мелких элементов на любой ширине", async () => {
  await pool(everyState(SIZES, async (width, height, name, prepare) => {
    const page = await openStudio(env, { width, height, touch: width < 900 });
    await prepare(page);
    await settle(page);
    const report = await page.evaluate(() => {
      const visible = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.closest(".visually-hidden");
      const label = (el) => `${el.tagName}#${el.id} ${el.textContent.trim().slice(0, 24)}`;
      const targets = [...document.querySelectorAll("button, input, select, .switch")].filter(visible).filter((el) => !el.closest(".switch, .swatch--custom") || el.matches(".switch"));
      const scope = document.querySelector("dialog[open]") ?? document;
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        sideways: [...document.querySelectorAll(".panel__scroll, .dialog__body, .topbar, .view-options, .tools")].filter(visible).filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className),
        small: targets.filter((el) => el.offsetWidth < 43.5 || el.offsetHeight < 43.5).map(label),
        clipped: [...scope.querySelectorAll("button, label, h2, h3")].filter(visible).filter((el) => el.scrollWidth > el.clientWidth + 1 && el.clientWidth && getComputedStyle(el).display !== "inline").map(label),
        outside: targets.filter((el) => { const r = el.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map(label),
      };
    });
    assert.deepEqual(report, { overflow: 0, sideways: [], small: [], clipped: [], outside: [] }, `${width}×${height}, ${name}`);
    await page.context().close();
  }));
});

test("Tab обходит все элементы и у каждого виден фокус", async () => {
  const page = await openStudio(env);
  const seen = new Set();
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press("Tab");
    const item = await page.evaluate(() => {
      const el = document.activeElement;
      const { outlineStyle, outlineWidth } = getComputedStyle(el);
      return el === document.body ? null : { key: el.id || el.outerHTML.slice(0, 90), outline: outlineStyle !== "none" && parseFloat(outlineWidth) >= 2 };
    });
    if (!item) break;
    assert.ok(item.outline, `нет видимого фокуса: ${item.key}`);
    seen.add(item.key);
  }
  for (const id of ["planCanvas", "sceneCanvas", "catalogSearch"]) assert.ok(seen.has(id), `недостижим ${id}`);
  await page.context().close();
});

test("вкладки переключаются стрелками", async () => {
  const page = await openStudio(env);
  await page.getByRole("tab", { name: "Каталог" }).focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.getByRole("tab", { name: "Слои" }).getAttribute("aria-selected"), "true");
  assert.ok(await page.locator("#layersPanel").isVisible());
  await page.keyboard.press("End");
  assert.ok(await page.locator("#projectPanel").isVisible());
  await page.context().close();
});

test("анимации не дольше 500 мс, не бесконечны и меняют только прозрачность и сдвиг", async () => {
  const page = await openStudio(env, { width: 375, height: 667, touch: true });
  const collect = () => page.evaluate(() => document.getAnimations().map((a) => ({
    duration: a.effect.getTiming().duration, iterations: a.effect.getTiming().iterations,
    properties: a.effect.getKeyframes().flatMap((k) => Object.keys(k)).filter((k) => !["offset", "computedOffset", "easing", "composite"].includes(k)),
  })));
  const allowed = new Set(["opacity", "transform", "visibility", "backgroundColor", "borderColor", "borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "color"]);
  for (const action of ["#inspectorToggle", "#inspectorClose", '[data-command="help"]']) {
    await page.locator(action).click();
    const animations = await collect();
    assert.ok(animations.length, action);
    for (const { duration, iterations, properties } of animations) {
      assert.ok(duration <= 500 && iterations === 1);
      for (const property of properties) assert.ok(allowed.has(property), property);
    }
    await settle(page);
  }
  await page.context().close();
});

test("при prefers-reduced-motion панель проявляется без сдвига", async () => {
  const page = await openStudio(env, { width: 375, height: 667, touch: true, reducedMotion: "reduce" });
  assert.equal(await page.locator("#inspector").evaluate((el) => getComputedStyle(el).transform), "none");
  assert.match(await page.locator("#inspector").evaluate((el) => getComputedStyle(el).transitionDuration), /0\.1s/);
  await page.context().close();
});

test("раскладка не прыгает при загрузке", async () => {
  for (const [width, height] of [[375, 667], [1440, 900]]) {
    const page = await openStudio(env, { width, height, init: { script: () => {
      window.shift = 0;
      new PerformanceObserver((list) => list.getEntries().forEach((e) => (window.shift += e.value))).observe({ type: "layout-shift", buffered: true });
    } } });
    await settle(page);
    const shift = await page.evaluate(() => window.shift);
    assert.ok(shift < 0.1, `CLS ${shift} при ширине ${width}`);
    await page.context().close();
  }
});

test("неизвестный адрес показывает 404.html с рабочей ссылкой", async () => {
  const page = await env.browser.newPage();
  const response = await page.goto(`${env.url}rooms/missing`);
  assert.equal(response.status(), 404);
  await page.getByRole("link", { name: "Открыть редактор" }).click();
  await ready(page);
  await page.close();
});

test("автономный файл работает по file://, а исходный index.html объясняет отказ", async () => {
  const path = join(await mkdtemp(join(tmpdir(), "atelier-")), "atelier8.html");
  await writeFile(path, await buildStandalone());
  const page = await env.browser.newPage();
  const problems = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto(pathToFileURL(path).href);
  await page.getByRole("button", { name: /^Диван/ }).click();
  assert.match(await page.locator("#toast").textContent(), /Диван: добавлено/);
  await page.getByRole("tab", { name: "Проект" }).click();
  await page.getByRole("button", { name: "Исходный чертёж" }).click();
  assert.ok(await page.locator(".drawing").evaluate((img) => img.decode().then(() => img.naturalWidth)));
  assert.deepEqual(problems, []);
  await page.goto(pathToFileURL(fileURLToPath(new URL("../../index.html", import.meta.url))).href);
  assert.match(await page.locator("#startupError").textContent(), /открыта как файл/);
  await page.close();
});
