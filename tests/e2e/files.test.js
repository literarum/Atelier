/** Сохранение, импорт, экспорт, восстановление и поведение при сбоях. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { KEY, inStudio, launch, openStudio, project, ready, selection } from "./helpers.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());
/** expected — предупреждение, которое приложение само пишет в консоль о штатно обработанном сбое. */
const scenario = (name, { expected, ...options }, run) =>
  test(name, async () => {
    const page = await openStudio(env, options);
    await run(page);
    assert.deepEqual(page.problems.filter((text) => !expected?.test(text)), []);
    await page.context().close();
  });

const upload = (page, content, name = "p.json") =>
  page.locator("#fileInput").setInputFiles({ name, mimeType: "application/json", buffer: Buffer.from(typeof content === "string" ? content : JSON.stringify(content)) });
const download = async (page, button) => {
  const [file] = await Promise.all([page.waitForEvent("download"), button.click()]);
  return { name: file.suggestedFilename(), body: await readFile(await file.path()) };
};
const stored = (value, key = KEY) => ({ script: ([k, v]) => localStorage.setItem(k, v), arg: [key, typeof value === "string" ? value : JSON.stringify(value)] });

scenario("проект переживает перезагрузку", {}, async (page) => {
  await page.getByRole("button", { name: /^Стул/ }).click();
  const before = await project(page);
  await page.waitForFunction(() => /Сохранено/i.test(document.querySelector("#saveStatus").textContent));
  await page.reload();
  await ready(page);
  assert.deepEqual((await project(page)).objects, before.objects);
});

scenario("закрытие сразу после правки не теряет её", {}, async (page) => {
  await page.getByRole("button", { name: /^Стул/ }).click();
  const count = (await project(page)).objects.length;
  await page.reload();
  await ready(page);
  assert.equal((await project(page)).objects.length, count);
});

scenario("экспортированный JSON импортируется обратно", {}, async (page) => {
  await page.getByRole("button", { name: /^Диван/ }).click();
  const { name, body } = await download(page, page.locator(".topbar").getByRole("button", { name: "Скачать JSON" }));
  assert.equal(name, "atelier8-project.json");
  const saved = JSON.parse(body);
  await page.keyboard.press("Control+z");
  await upload(page, saved);
  await page.locator("#dialogConfirm").click();
  assert.equal((await project(page)).objects.length, saved.objects.length);
  await page.keyboard.press("Control+z");
  assert.equal((await project(page)).objects.length, saved.objects.length - 1, "импорт отменяется");
});

scenario("CSV и оба PNG скачиваются, раскладка возвращается", {}, async (page) => {
  const csv = await download(page, page.getByRole("button", { name: "Экспликация CSV" }));
  assert.equal(csv.body.subarray(0, 3).toString("hex"), "efbbbf", "BOM нужен Excel для кириллицы");
  assert.match(csv.body.toString(), /10,36/);
  await page.getByRole("button", { name: "2D", exact: true }).click();
  const scene = await download(page, page.getByRole("button", { name: "3D-вид PNG" }));
  assert.equal(scene.body.subarray(1, 4).toString(), "PNG");
  assert.ok(scene.body.length > 8000, "снимок 3D не должен быть пустым");
  assert.equal(await page.locator("#stage").getAttribute("data-layout"), "plan");
  const plan = await download(page, page.getByRole("button", { name: "План PNG" }));
  assert.equal(plan.body.subarray(1, 4).toString(), "PNG");
});

scenario("импорт не исполняет разметку из файла", {}, async (page) => {
  const evil = `"><img src=x onerror="window.pwned=1"><script>window.pwned=1</script>`;
  const data = structuredClone(await project(page));
  data.meta = { ...data.meta, title: evil, address: evil };
  data.rooms[0].name = evil.slice(0, 80);
  await upload(page, data);
  await page.locator("#dialogConfirm").click();
  await page.locator('[data-kind="room"]').first().click();
  await page.getByRole("button", { name: "Удалить помещение" }).click();
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  assert.equal(await page.locator('img[src="x"]').count(), 0);
  assert.equal(await page.locator("#projectTitle").textContent(), evil.slice(0, 120));
});

scenario("некорректные файлы отклоняются понятным сообщением", {}, async (page) => {
  const before = await project(page);
  const broken = (change) => {
    const copy = structuredClone(before);
    change(copy);
    return copy;
  };
  const files = {
    "не JSON": "{oops",
    "пустой объект": "{}",
    null: "null",
    массив: "[]",
    "цвет с разметкой": broken((p) => (p.rooms[0].color = `red" onload="x`)),
    "неизвестная мебель": broken((p) => (p.objects[0].type = "constructor")),
    "пересечение комнат": broken((p) => Object.assign(p.rooms[1], { x: p.rooms[0].x, y: p.rooms[0].y })),
    "бесконечные числа": JSON.stringify(before).replace(/"w":[\d.]+/, '"w":1e999'),
    "повтор id": broken((p) => (p.objects[1].id = p.objects[0].id)),
    "слишком большой": " ".repeat(2 * 1024 * 1024 + 1),
  };
  for (const [name, content] of Object.entries(files)) {
    await page.evaluate(() => (document.querySelector("#toast").textContent = ""));
    await upload(page, content);
    await page.waitForFunction(() => /отклон/.test(document.querySelector("#toast").textContent), null, { timeout: 3000 }).catch(() => assert.fail(`не отклонён: ${name}`));
    assert.doesNotMatch(await page.locator("#toast").textContent(), /Unexpected|JSON at|undefined/, name);
    assert.ok(!(await page.locator("#dialog").isVisible()), name);
  }
  assert.deepEqual(await project(page), before);
});

scenario("повреждённое сохранение не ломает запуск и доступно для скачивания", { init: stored("{broken"), expected: /Сохранённый проект не прочитан/ }, async (page) => {
  assert.equal(await page.locator("#saveStatus").getAttribute("data-status"), "damaged");
  await page.getByRole("tab", { name: "Проект" }).click();
  const file = await download(page, page.getByRole("button", { name: "Скачать повреждённое сохранение" }));
  assert.equal(file.body.toString(), "{broken");
});

test("проект прежней версии можно открыть", async () => {
  const legacy = JSON.parse(await readFile(new URL("../unit/fixtures/golden-project.json", import.meta.url), "utf8"));
  const page = await openStudio(env, { init: stored(legacy, "atelier8_project_reference_v2") });
  await page.getByRole("tab", { name: "Проект" }).click();
  await page.getByRole("button", { name: "Открыть прежний проект" }).click();
  await page.locator("#dialogConfirm").click();
  assert.equal((await project(page)).rooms.length, legacy.rooms.length);
  await page.context().close();
});

scenario("запрет localStorage не мешает работать", {
  expected: /не прочитан|Автосохранение недоступно/,
  init: { script: () => Object.defineProperty(window, "localStorage", { get() { throw new DOMException("denied", "SecurityError"); } }) },
}, async (page) => {
  await page.getByRole("button", { name: /^Стул/ }).click();
  await page.waitForFunction(() => document.querySelector("#saveStatus").dataset.status === "failed");
});

scenario("правка в другой вкладке предлагается к загрузке", {}, async (page) => {
  const other = await page.context().newPage();
  await other.goto(env.url);
  await other.getByRole("button", { name: /^Стул/ }).click();
  await other.waitForFunction(() => document.querySelector("#saveStatus").dataset.status === "saved");
  await page.bringToFront();
  await page.evaluate(() => dispatchEvent(new Event("focus")));
  await page.locator("#dialog").waitFor();
  await page.locator("#dialogConfirm").click();
  assert.deepEqual((await project(page)).objects, (await project(other)).objects);
});

scenario("очистка сбрасывает и название, отмена возвращает всё", {}, async (page) => {
  const before = await project(page);
  await page.getByRole("tab", { name: "Проект" }).click();
  await page.getByRole("button", { name: "Очистить проект" }).click();
  await page.locator("#dialogConfirm").click();
  assert.equal((await project(page)).rooms.length, 0);
  assert.doesNotMatch(await page.locator("#projectTitle").textContent(), /№ 8/);
  await page.locator("#inspectorBody").getByRole("button", { name: "Калибровать по обмеру" }).click();
  assert.match(await page.locator("#toast").textContent(), /Сначала создайте/);
  await page.keyboard.press("Control+z");
  assert.deepEqual(await project(page), before);
});

scenario("без WebGL работает программная отрисовка", {
  expected: /включён программный рендер/,
  init: { script: () => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type === "webgl2" ? null : original.call(this, type, ...rest);
    };
  } },
}, async (page) => {
  const colors = await inStudio(page, async ({ scene }) => {
    const { width, height } = scene.canvas;
    const pixels = scene.canvas.getContext("2d").getImageData(0, 0, width, height).data;
    return new Set(Array.from({ length: 4000 }, (_, i) => pixels[Math.floor((i * pixels.length) / 16000) * 4])).size;
  });
  assert.ok(colors > 5, `в кадре должно быть изображение, оттенков: ${colors}`);
  const box = await page.locator("#sceneCanvas").boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  assert.ok(await selection(page));
});
