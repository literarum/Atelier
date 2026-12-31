/**
 * Снимает обложку для соцсетей assets/images/og-cover.png с обставленного примера.
 * Запуск: npm run cover. Открывается чистый браузер, поэтому на снимок попадает только то, что видит новый человек.
 */
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { serve } from "./serve.mjs";

const TARGET = fileURLToPath(new URL("../assets/images/og-cover.png", import.meta.url));
/** Свет в 3D накапливается по кадрам; без видеокарты это занимает до нескольких минут. */
const PATIENCE = 400_000;

const server = await serve();
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, locale: "ru-RU", reducedMotion: "reduce" });
page.setDefaultTimeout(PATIENCE);
await page.addInitScript(() => (localStorage.atelier8_preferences_v1 = JSON.stringify({ quality: "high", welcomed: true })));
await page.goto(server.url);
await page.waitForFunction(() => document.querySelector("#boot")?.hidden);
await page.evaluate(`import(new URL("src/main.js", document.baseURI)).then(({ studio }) => { studio.projects.demo(); studio.dialog.close(); })`);
// Экран загрузки сначала появляется, а затем уходит, когда свет в 3D посчитан целиком.
await page.waitForFunction(() => !document.querySelector("#boot").hidden);
await page.waitForFunction(() => document.querySelector("#boot").hidden);
await page.waitForTimeout(1000);
await page.evaluate(`import(new URL("src/main.js", document.baseURI)).then(({ studio }) => studio.toast.hide())`);
await page.waitForTimeout(1000);
await page.screenshot({ path: TARGET });
console.log(`${TARGET}: ${await page.locator("#projectTitle, .project-name").first().innerText().catch(() => "снято")}`);
await browser.close();
server.close();
