/** Клавиатура, движение, запуск и метаданные страницы. */
import assert from "node:assert/strict";
import { pathToFileURL, fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { buildStandalone } from "../../scripts/build-standalone.mjs";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { INITIAL } from "../../src/data/initial-project.js";
import { addItem, KEY, launch, openStudio, ready } from "./helpers.js";
import { settle } from "./states.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());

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
  assert.ok(await page.locator("#repairPanel").isVisible());
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.getByRole("tab", { name: "Слои" }).getAttribute("aria-selected"), "true");
  assert.ok(await page.locator("#layersPanel").isVisible());
  await page.keyboard.press("End");
  assert.ok(await page.locator("#projectPanel").isVisible());
  await page.context().close();
});

test("анимации не дольше 500 мс, не бесконечны и меняют только прозрачность и сдвиг", async () => {
  const page = await openStudio(env, { width: 375, height: 667, touch: true, reducedMotion: "no-preference" });
  const collect = () => page.evaluate(() => document.getAnimations().map((a) => ({
    duration: a.effect.getTiming().duration, iterations: a.effect.getTiming().iterations,
    properties: a.effect.getKeyframes().flatMap((k) => Object.keys(k)).filter((k) => !["offset", "computedOffset", "easing", "composite"].includes(k)),
  })));
  const allowed = new Set(["opacity", "transform", "scale", "visibility", "boxShadow", "display", "overlay", "backgroundColor", "borderColor", "borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "color"]);
  for (const action of ["#inspectorToggle", "#inspectorClose", '.view-options [data-command="help"]']) {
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
  const path = join(await mkdtemp(join(tmpdir(), "atelier-")), "atelier.html");
  await writeFile(path, await buildStandalone());
  const page = await env.browser.newPage();
  // Знакомство ждёт настоящей сборки 3D: без видеокарты на загруженной машине она идёт дольше минуты.
  page.setDefaultTimeout(180000);
  // Проект с исходным чертежом: видно, что и картинки вложены в файл.
  await page.addInitScript(([key, value]) => {
    localStorage.atelier8_preferences_v1 ??= JSON.stringify({ quality: "low" });
    localStorage[key] ??= value;
  }, [KEY, JSON.stringify(INITIAL)]);
  const problems = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto(pathToFileURL(path).href);
  await page.getByRole("button", { name: "К плану", exact: true }).click();
  await addItem(page, "sofa");
  assert.match(await page.locator("#toast").textContent(), /Диван: добавлено/);
  await page.getByRole("tab", { name: "Проект" }).click();
  await page.getByRole("button", { name: "Исходный чертёж" }).click();
  assert.ok(await page.locator(".drawing").evaluate((img) => img.decode().then(() => img.naturalWidth)));
  assert.deepEqual(problems, []);
  await page.goto(pathToFileURL(fileURLToPath(new URL("../../index.html", import.meta.url))).href);
  assert.match(await page.locator("#startupError").textContent(), /открыта как файл/);
  await page.close();
});
