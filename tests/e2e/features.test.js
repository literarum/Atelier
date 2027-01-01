/** Проекты, варианты, версии, каталог, группы, вывод на печать, тема и запасные режимы. */
import assert from "node:assert/strict";
import { after, before } from "node:test";
import { INITIAL } from "../../src/data/initial-project.js";
import { act, addItem, BROWSER, clickPlan, download, dragPlan, emptyProject, inStudio, launch, loadScene, NO_TOUCH, planPoint, project, ready, run, scenarios, selection, toast } from "./helpers.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());
const scenario = scenarios(() => env);

scenario("вариант создаётся, сравнивается с исходным и удаляется", {}, async (page) => {
  await page.locator(".project__title").click();
  await act(page, "variant").click();
  assert.match(await page.locator("#projectTitle").textContent(), /вариант 2/);
  await addItem(page, "sofa");
  const count = (await project(page)).objects.length;
  await page.locator(".project__title").click();
  await act(page, "compare").click();
  const row = page.locator("#dialog tr", { hasText: "Предметов" });
  assert.match(await row.textContent(), new RegExp(`${count}${count - 1}`));
  await page.locator("#dialogConfirm").click();
  await page.locator(".project__title").click();
  await act(page, "open").click();
  assert.equal((await project(page)).objects.length, count - 1, "исходный проект не изменился");
  await page.locator(".project__title").click();
  await act(page, "remove").click();
  await page.locator("#dialogConfirm").click();
  await page.locator(".project__title").click();
  assert.equal(await act(page, "open").count(), 0);
});

scenario("готовая планировка открывается рядом и переживает перезагрузку", {}, async (page) => {
  await run(page, "newProject");
  await page.locator('#dialog [data-id="two"]').click();
  const opened = await project(page);
  assert.ok(opened.rooms.length > 4);
  await page.reload();
  await ready(page);
  assert.deepEqual((await project(page)).rooms, opened.rooms);
  await page.locator(".project__title").click();
  await page.locator("#dialog").getByText(INITIAL.meta.title).first().waitFor();
});

scenario("пустой проект подсказывает, с чего начать", {}, async (page) => {
  await emptyProject(page);
  assert.equal((await project(page)).rooms.length, 0);
  assert.match(await toast(page), /обмера/);
  await run(page, "estimate");
  assert.match(await toast(page), /Сначала создайте/);
});

scenario("версия сохраняется и возвращается, прежнее состояние не теряется", {}, async (page) => {
  await run(page, "versions");
  await act(page, "capture").click();
  await act(page, "restore").first().waitFor();
  await page.locator("#dialogConfirm").click();
  const before = await project(page);
  await addItem(page, "sofa");
  await run(page, "versions");
  await act(page, "restore").last().click();
  await page.locator("#dialog").waitFor({ state: "hidden" });
  assert.deepEqual((await project(page)).objects, before.objects);
  await run(page, "versions");
  await act(page, "restore").nth(1).waitFor();
});

scenario("ссылка открывает копию проекта без адреса и заметок", {}, async (page) => {
  await inStudio(page, ({ store }) => {
    store.commit((p) => {
      p.meta.address = "Секретный адрес";
      p.rooms[0].name = "Мастерская";
    });
  });
  await run(page, "share");
  const link = await page.locator("#shareLink").inputValue();
  assert.ok(link.length < 8000, `ссылка слишком длинная: ${link.length}`);
  await page.locator("#dialogConfirm").click();
  await page.goto(link);
  await page.reload();
  await ready(page);
  await page.getByText("Открыть проект из ссылки?").waitFor();
  await page.locator("#dialogConfirm").click();
  const opened = await project(page);
  assert.equal(opened.rooms[0].name, "Мастерская");
  assert.ok(!JSON.stringify(opened).includes("Секретный"));
  assert.ok(!page.url().includes("#p="), "адресная строка очищена");
});

scenario("повреждённая ссылка не мешает запуску", {}, async (page) => {
  await page.goto(`${env.url}#p=AAAA`);
  await page.reload();
  await ready(page);
  await page.waitForFunction(() => /Ссылка не читается/.test(document.querySelector("#toastText").textContent));
});

scenario("предмет перетаскивается из каталога на план", {}, async (page) => {
  const start = (await project(page)).objects.length;
  await page.locator("#catalogSearch").fill("кресло");
  const row = await page.locator('.card__main[data-type="armchair"]').boundingBox();
  const to = await planPoint(page, 1.5, 1.5);
  await page.mouse.move(row.x + 60, row.y + 20);
  await page.mouse.down();
  await page.mouse.move(row.x + 120, row.y + 30, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  let { objects } = await project(page);
  assert.equal(objects.length, start + 1);
  assert.ok(Math.abs(objects.at(-1).x - 1.5) < 0.2 && Math.abs(objects.at(-1).y - 1.5) < 0.2);
  await page.mouse.move(row.x + 60, row.y + 20);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  ({ objects } = await project(page));
  assert.equal(objects.length, start + 1, "Esc отменяет перенос");
});

scenario("телефон: предмет переносится пальцем вбок", { width: 390, height: 844, touch: true, skip: NO_TOUCH }, async (page) => {
  const start = (await project(page)).objects.length;
  await page.locator("#libraryToggle").tap();
  await page.waitForTimeout(400);
  await page.locator("#catalogSearch").fill("кресло");
  const row = await page.locator('.card__main[data-type="armchair"]').boundingBox();
  const to = await planPoint(page, 1.5, 1.5);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
  await touch("touchStart", [row.x + 40, row.y + 20]);
  for (let i = 1; i <= 6; i++) await touch("touchMove", [row.x + 40 + i * 15, row.y + 20]);
  await touch("touchMove", [to.x, to.y]);
  await page.waitForTimeout(350);
  await touch("touchMove", [to.x + 1, to.y]);
  await touch("touchEnd");
  assert.equal((await project(page)).objects.length, start + 1);
  assert.ok(await page.locator("#library").isHidden());
});

scenario("группа: Shift, рамка, выравнивание, копирование и одна отмена", {}, async (page) => {
  const at = (name) => project(page).then(({ objects }) => objects.find((o) => o.type === name));
  const [stove, sink] = [await at("stove"), await at("sink")];
  await clickPlan(page, stove.x, stove.y);
  await page.keyboard.down("Shift");
  await clickPlan(page, sink.x, sink.y);
  await page.keyboard.up("Shift");
  assert.equal((await selection(page)).kind, "group");
  await page.getByRole("button", { name: "По левому краю" }).click();
  const left = async (type) => { const o = await at(type); return o.x - (o.rotation % 180 ? o.d : o.w) / 2; };
  assert.ok(Math.abs((await left("stove")) - (await left("sink"))) < 0.002);
  const count = (await project(page)).objects.length;
  await page.locator("#planCanvas").focus();
  await page.keyboard.press("Control+c");
  await page.keyboard.press("Control+v");
  assert.equal((await project(page)).objects.length, count + 2);
  await page.keyboard.press("Control+z");
  assert.equal((await project(page)).objects.length, count);
  await page.keyboard.press("Control+a");
  assert.equal((await selection(page)).ids.length, count);
  await page.keyboard.press("Delete");
  assert.equal((await project(page)).objects.length, 0);
  await page.locator("#toastAction").click();
  assert.equal((await project(page)).objects.length, count, "«Вернуть» отменяет удаление");
});

scenario("свой предмет создаётся, ставится, меняется и удаляется", {}, async (page) => {
  await page.getByRole("button", { name: "Свой предмет" }).click();
  await page.locator("#customName").fill("Комод деда");
  await page.locator("#customW").fill("0.9");
  await page.locator("#dialogConfirm").click();
  await page.getByRole("button", { name: /^Комод деда/ }).click();
  const item = (await project(page)).objects.at(-1);
  assert.deepEqual([item.type, item.name, item.w], ["custom", "Комод деда", 0.9]);
  await page.reload();
  await ready(page);
  await page.getByRole("button", { name: "Изменить «Комод деда»" }).click();
  await page.getByRole("button", { name: "Удалить из каталога" }).click();
  assert.equal(await page.locator("#library").getByRole("button", { name: /^Комод деда/ }).count(), 0);
  assert.equal((await project(page)).objects.at(-1).name, "Комод деда", "на плане предмет остаётся");
});

scenario("кухня из модулей: состав, ширина, порядок", {}, async (page) => {
  await inStudio(page, (studio) => {
    const kitchen = studio.store.data.rooms.find((r) => r.name === "Гостиная");
    studio.select({ kind: "room", id: kitchen.id });
  });
  await addItem(page, "kitchenrun");
  const run1 = (await project(page)).objects.at(-1);
  assert.equal(run1.type, "kitchenrun", await toast(page));
  await page.getByRole("button", { name: "Удалить модуль 1" }).click();
  const shorter = (await project(page)).objects.at(-1);
  assert.equal(shorter.modules.length, run1.modules.length - 1);
  assert.ok(Math.abs(shorter.w - shorter.modules.reduce((sum, m) => sum + m.w, 0)) < 1e-6);
  await page.getByRole("button", { name: "Сдвинуть модуль 1 вправо" }).click();
  assert.equal((await project(page)).objects.at(-1).modules[1].kind, shorter.modules[0].kind);
});

scenario("PDF, SVG, DXF и смета скачиваются", {}, async (page) => {
  await run(page, "pdf");
  const pdf = await download(page, () => page.locator("#dialogConfirm").click());
  assert.equal(pdf.body.subarray(0, 5).toString(), "%PDF-");
  await run(page, "exportSvg");
  const svg = await download(page, () => page.locator("#dialogConfirm").click());
  assert.match(svg.body.toString(), /^<(\?xml|svg)/);
  const dxf = await download(page, () => run(page, "exportDxf"));
  assert.match(dxf.body.toString("latin1"), /AC1009/);
  await run(page, "estimate");
  const csv = await download(page, () => act(page, "csv").click());
  assert.match(csv.body.toString(), /Гостиная/);
});

scenario("проверка удобства ведёт к предмету", {}, async (page) => {
  await run(page, "diagnose");
  await page.locator("#dialog .findings .row").first().click();
  assert.ok(await selection(page));
  assert.ok(!(await page.locator("#dialog").isVisible()));
});

scenario("тема выбирается, запоминается и применяется до отрисовки", {}, async (page) => {
  const surface = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await surface();
  await page.getByRole("tab", { name: "Проект" }).click();
  await page.locator("#themeSelect").selectOption("dark");
  assert.notEqual(await surface(), light);
  await page.reload();
  await ready(page);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
});

scenario("новый человек видит приветствие, а не чужую квартиру", { welcomed: false, fresh: true }, async (page) => {
  await page.getByText("Добро пожаловать в Atelier").waitFor();
  const empty = await project(page);
  assert.deepEqual([empty.rooms.length, empty.objects.length, empty.meta.title, empty.meta.address], [0, 0, "Новый проект", ""]);
  assert.ok(!(await page.locator("body").innerText()).includes(INITIAL.meta.title));
  assert.equal(await page.locator('[data-command="restoreReference"]').getAttribute("hidden"), "");
  // Окно можно закрыть: на пустом плане остаётся подсказка с тем же первым шагом.
  await page.keyboard.press("Escape");
  await page.locator("#planStart").getByRole("button", { name: "Создать проект" }).click();
  await page.locator('#dialog [data-id="two"]').click();
  assert.ok((await project(page)).rooms.length > 4);
  assert.equal(await page.locator("#planStart").isVisible(), false);
  // Пустой черновик в список не попадает.
  assert.deepEqual(await inStudio(page, ({ storage }) => storage.shelf()), []);
  await page.reload();
  await ready(page);
  assert.ok((await project(page)).rooms.length > 4);
});

scenario("из приветствия открывается пример и создаётся пустой проект", { welcomed: false, fresh: true }, async (page) => {
  await act(page, "demo").click();
  const demo = await project(page);
  assert.ok(demo.objects.length > 40);
  assert.notEqual(demo.meta.title, INITIAL.meta.title);
  assert.equal(demo.meta.address ?? "", "");
  await emptyProject(page);
  await page.locator("#planStart").getByRole("button", { name: "Начертить комнату" }).click();
  assert.equal(await page.locator("#planStart").isVisible(), false);
  await dragPlan(page, [0, 0], [3, 4]);
  assert.equal((await project(page)).rooms.length, 1);
});

scenario("знакомство показывается один раз", { welcomed: false }, async (page) => {
  await page.getByText("Как всё устроено").waitFor();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => /welcomed/.test(localStorage.atelier8_preferences_v1 ?? ""));
  await page.reload();
  await ready(page);
  await page.waitForTimeout(200);
  assert.ok(!(await page.locator("#dialog").isVisible()));
});

scenario("напоминание скачать файл появляется после долгой работы и ведёт к скачиванию", {}, async (page) => {
  const reminded = await inStudio(page, async (studio) => {
    const { rooms } = studio.store.data;
    for (let i = 0; i < 400 && !/не скачивали/.test(document.querySelector("#toastText").textContent); i++) {
      studio.store.commit((p) => void (p.rooms[0].name = `${rooms[0].name} ${i}`));
    }
    return document.querySelector("#toastText").textContent;
  });
  assert.match(reminded, /не скачивали/);
  const file = await download(page, () => page.locator("#toastAction").click());
  assert.match(file.name, /json$/);
});

scenario("сбой шейдера включает запасной рендер", {
  quality: "low",
  expected: /программный рендер/,
  init: { script: () => { WebGL2RenderingContext.prototype.linkProgram = () => {}; } },
}, async (page) => {
  await loadScene(page);
  const painted = await inStudio(page, ({ scene }) => Boolean(scene.canvas.getContext("2d")));
  assert.ok(painted);
  assert.ok(await page.locator("#sceneCanvas").isVisible());
});

scenario("после разового сбоя видеодрайвера полный 3D возвращается, после второго рисует процессор", { quality: "low", expected: /видеодрайвер|программный рендер/ }, async (page) => {
  await loadScene(page);
  const [once, twice] = await inStudio(page, async ({ scene }) => {
    const wait = async (test) => {
      for (const end = performance.now() + 60000; performance.now() < end && !test();) await new Promise((done) => setTimeout(done, 50));
    };
    const crash = () => {
      const broken = scene.engine;
      broken.frame = () => { throw new Error("сбой кадра"); };
      scene.requestRender();
      return broken;
    };
    let broken = crash();
    await wait(() => scene.engine && scene.engine !== broken);
    const first = scene.simple;
    broken = crash();
    await wait(() => scene.engine && scene.engine !== broken);
    return [first, scene.simple];
  });
  assert.equal(once, false, "после первого сбоя 3D остаётся полным");
  assert.equal(twice, true, "после второго рисует процессор");
});

scenario("поиск ведёт туда, где это настраивают: пол, дверь, сети", {}, async (page) => {
  const search = page.locator("#catalogSearch");
  const hint = (title) => page.locator("#catalogList [data-hint]", { hasText: title });
  await search.fill("ламинат");
  await hint("Отделка пола").click();
  assert.match(await page.locator(".picker, dialog[open]").first().textContent(), /Пол/);
  await page.keyboard.press("Escape");
  await search.fill("балконная дверь");
  await hint("Балконная дверь или блок").click();
  assert.deepEqual(await inStudio(page, ({ plan }) => [plan.tool, plan.variant.balcony]), ["balcony", "block:right"]);
  await search.fill("канализация");
  await hint("Инженерные сети").click();
  await page.locator("#dialog[open]").waitFor();
});

scenario("телефон не загружает 3D, пока оно не открыто", { width: 390, height: 844, touch: true }, async (page) => {
  // Браузер помнит только 250 последних загрузок, а файлов больше, поэтому запросы считает сам тест.
  const engine = (request) => request.url().includes("render/engine.js");
  let early = false;
  page.on("request", (request) => (early ||= engine(request)));
  await page.reload();
  await ready(page);
  await page.waitForTimeout(300);
  assert.equal(early, false);
  await Promise.all([page.waitForRequest(engine), inStudio(page, (studio) => studio.loader.finish({ skipped: true })).then(() => page.getByRole("button", { name: "3D", exact: true }).tap())]);
});

scenario("редактор открывается без сети, адрес страницы любой", { skip: BROWSER === "webkit" && "Playwright не управляет сервис-воркерами в WebKit" }, async (page) => {
  await page.goto(`${env.url}?offline`);
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 8000 });
  env.server.offline = true;
  try {
    await page.goto(`${env.url}?offline#x`);
    await page.reload();
    await ready(page);
    await loadScene(page);
    assert.ok(await inStudio(page, ({ scene }) => Boolean(scene)));
    await addItem(page, "sofa");
  } finally {
    env.server.offline = false;
  }
});
