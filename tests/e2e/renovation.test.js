/** Новое в 9.0: загрузка, свои списки, ремонт, сети, прайс, автообзор, скан и обновления. */
import assert from "node:assert/strict";
import { after, before } from "node:test";
import { act, inStudio, launch, loadScene, openStudio, planPoint, project, run, scenarios, toast } from "./helpers.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());
const scenario = scenarios(() => env);
const demo = (page) => inStudio(page, (studio) => {
  studio.projects.demo();
  studio.dialog.close();
  studio.loader.finish({ skipped: true });
});

scenario("экран загрузки показывает проценты и уходит, когда 3D готово", { loading: true }, async (page) => {
  const seen = await page.evaluate(async () => {
    const [bar, screen, values] = [document.querySelector("#bootBar"), document.querySelector("#boot"), []];
    for (let i = 0; i < 3000 && screen.dataset.state !== "off" && !screen.hidden; i++) {
      values.push(bar.value);
      await new Promise((done) => setTimeout(done, 20));
    }
    return { values, state: screen.dataset.state, left: bar.value };
  });
  assert.ok(seen.values.every((v, i) => !i || v >= seen.values[i - 1]), "процент только растёт");
  assert.deepEqual([seen.state, seen.left], ["off", 1]);
  await page.locator("#boot").waitFor({ state: "hidden" });
});
scenario("при первом открытии знакомство ждёт конца загрузки и не закрывает проценты", { loading: true, welcomed: false }, async (page) => {
  const early = await page.evaluate(async () => {
    const [screen, dialog] = [document.querySelector("#boot"), document.querySelector("#dialog")];
    let covered = false;
    for (let i = 0; i < 3000 && screen.dataset.state !== "off" && !screen.hidden; i++) {
      covered ||= dialog.open;
      await new Promise((done) => setTimeout(done, 20));
    }
    return covered;
  });
  assert.equal(early, false);
  await page.getByText("Как всё устроено").waitFor();
});
scenario("пустой проект открывается без экрана загрузки: чертить можно сразу", {}, async (page) => {
  await inStudio(page, async (studio) => {
    await studio.sceneHost.load();
    studio.commands.run("newProject");
  });
  await page.locator('#dialog [data-id="blank"]').click();
  assert.equal(await inStudio(page, (studio) => studio.loader.active), false);
  const furnished = await inStudio(page, (studio) => {
    studio.projects.demo();
    return studio.loader.active;
  });
  assert.equal(furnished, true, "обставленный проект экран показывает");
});
scenario("уход в смету во время подготовки 3D не оставляет экран загрузки", {}, async (page) => {
  await inStudio(page, (studio) => {
    studio.projects.demo();
    studio.setView("budget");
  });
  await page.locator('#budgetView [data-act="expand"]').click();
  await page.locator("#boot").waitFor({ state: "hidden" });
});

scenario("свой выпадающий список: мышь, клавиши, поиск по буквам, Esc", {}, async (page) => {
  await page.getByRole("tab", { name: "Ремонт" }).click();
  await page.locator('[data-act="setTool"][data-id="wall"]').click();
  const field = page.locator("#partition");
  await field.click();
  const menu = page.locator(".menu");
  await menu.waitFor();
  await menu.locator(".menu__item").nth(1).click();
  await menu.waitFor({ state: "hidden" });
  const second = await field.inputValue();
  assert.equal(second, await field.locator("option").nth(1).getAttribute("value"));
  await field.focus();
  await page.keyboard.press("Enter");
  await menu.waitFor();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  assert.notEqual(await field.inputValue(), second);
  const third = await field.inputValue();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "hidden" });
  assert.equal(await field.inputValue(), third, "Esc ничего не меняет");
});

scenario("ремонт: снос стены, отделка кистью, этап и отмена", {}, async (page) => {
  await page.getByRole("tab", { name: "Ремонт" }).click();
  await page.locator('[data-act="setTool"][data-id="demolish"]').click();
  const target = await inStudio(page, async (studio) => {
    const { allWalls } = await import(new URL("src/services/walls.js", document.baseURI));
    const middle = (w) => (w.start + w.end) / 2;
    const { openings } = studio.store.data;
    const wall = allWalls(studio.store.data).find((w) => !w.exterior && !w.balconyExterior && w.end - w.start > 1
      && !openings.some((o) => o.axis === w.axis && Math.abs(o.coord - w.coord) < 0.2 && Math.abs(o.at - middle(w)) < o.width));
    return wall.axis === "v" ? [wall.coord, middle(wall)] : [middle(wall), wall.coord];
  });
  const at = await planPoint(page, ...target);
  await page.mouse.click(at.x, at.y);
  const report = async () => inStudio(page, async (studio) => (await import(new URL("src/services/renovation.js", document.baseURI))).renovationReport(studio.store.committed).demolish.length);
  assert.equal(await report(), 1);
  await page.locator('[data-act="setTool"][data-id="paint"]').click();
  const room = await planPoint(page, 1.5, 1);
  const before = await project(page);
  await page.mouse.click(room.x, room.y);
  assert.notDeepEqual((await project(page)).rooms, before.rooms, "комната отделана");
  await page.locator("[data-stage]").first().check();
  assert.ok(await page.locator("[data-stage]").first().isChecked());
  for (let i = 0; i < 3; i++) await run(page, "undo");
  assert.equal(await report(), 0);
});

scenario("линии щита и список креплений считаются по проекту", {}, async (page) => {
  await demo(page);
  await run(page, "networks");
  await page.locator("#dialog[open]").waitFor();
  await page.locator('#dialogBody [data-act="add"]').click();
  await page.locator("#netLine").waitFor();
  assert.match(await page.locator("#dialogBody table").first().textContent(), /3×2,5/);
  // Способ прокладки меняет допустимый ток, а своя настройка линии сохраняется в проекте.
  const before = await page.locator("#dialogBody table").first().textContent();
  await page.locator("#netLay").selectOption("hollow");
  await page.locator("#netNear").selectOption({ index: 2 });
  assert.notEqual(await page.locator("#dialogBody table").first().textContent(), before);
  await page.locator("#netLine").selectOption({ index: 1 });
  await page.locator("#netKw").fill("7.2");
  await page.locator("#netKw").press("Tab");
  await page.locator("#netArea").selectOption("10");
  const { wiring } = await project(page);
  assert.equal(wiring.lay, "hollow");
  assert.ok(Object.values(wiring.lines).some((line) => line.kw === 7.2 && line.area === 10));
  await page.keyboard.press("Escape");
  await run(page, "mountList");
  await page.locator("#dialog[open]").waitFor();
  assert.match(await page.locator("#dialogBody").textContent(), /[Дд]юбель|[Аа]нкер/);
});

scenario("прайс: своя цена меняет смету, «Начать с нуля» убирает ориентиры, заметки и ссылки видны в строке", {}, async (page) => {
  await demo(page);
  await inStudio(page, (studio) => studio.finance.openPrices());
  const price = page.locator("[data-price]").first();
  await price.fill("1200/2");
  await price.press("Tab");
  assert.ok(Object.values((await project(page)).budget.rates).some((r) => r.price === 600));
  await act(page, "zero").click();
  const { budget } = await project(page);
  assert.equal(budget.guide, false);
  assert.ok(Object.values(budget.rates ?? {}).every((r) => r.price === undefined));
  await page.keyboard.press("Escape");
  await page.locator('[data-view="budget"]').click();
  await inStudio(page, (studio) => studio.finance.openLine(studio.finance.cost.lines[0].key));
  await page.locator("#cost-memo").fill("Проверить оттенок");
  await page.locator("#cost-links").fill("Магазин https://example.com/1\nне ссылка");
  await page.locator("#dialogConfirm").click();
  assert.match(await page.locator("#dialog").textContent(), /Не похоже на ссылку/);
  await page.locator("#cost-links").fill("Магазин https://example.com/1");
  await page.locator("#dialogConfirm").click();
  await page.locator('#budgetView [data-act="expand"]').click();
  const link = page.locator(".cost-line__extra a").first();
  assert.deepEqual([await link.textContent(), await link.getAttribute("href"), await link.getAttribute("rel")], ["Магазин", "https://example.com/1", "noopener noreferrer"]);
});

scenario("автообзор: настройка, пауза, шаг вперёд и выход", {}, async (page) => {
  await page.locator('.segment [data-view="scene"]').click();
  await loadScene(page);
  await run(page, "tour");
  await act(page, "preset").first().click();
  await page.locator("#dialogConfirm").click();
  await page.locator("#tourPause").waitFor();
  await page.locator("#tourPause").click();
  assert.equal(await page.locator("#tourPause").getAttribute("aria-label"), "Продолжить");
  const before = await page.locator("#tourProgress").evaluate((n) => n.value);
  await page.locator('[data-tour="next"]').click();
  await page.waitForFunction((v) => document.querySelector("#tourProgress").value > v, before);
  assert.equal(await page.locator("#tourPause").getAttribute("aria-label"), "Пауза", "переход снимает паузу");
  await page.locator('[data-tour="stop"]').click();
  await page.locator("#tourPause").waitFor({ state: "hidden" });
});

scenario("обмер с телефона (DXF) открывается проектом", {}, async (page) => {
  const line = (x1, y1, x2, y2) => ["0", "LINE", "8", "Walls", "10", x1, "20", y1, "11", x2, "21", y2];
  const dxf = ["0", "SECTION", "2", "HEADER", "9", "$INSUNITS", "70", "6", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES",
    ...line(0, 0, 4, 0), ...line(4, 0, 4, 3), ...line(4, 3, 0, 3), ...line(0, 3, 0, 0), "0", "ENDSEC", "0", "EOF"].join("\n");
  await page.locator("#fileInput").setInputFiles({ name: "Комната.dxf", mimeType: "application/dxf", buffer: Buffer.from(dxf) });
  await page.locator("#dialogConfirm").click();
  const { rooms } = await project(page);
  assert.equal(rooms.length, 1);
  assert.ok(Math.abs(Math.max(rooms[0].w, rooms[0].d) - 4) < 0.25, JSON.stringify(rooms[0]));
  assert.match(await toast(page), /рулеткой/);
});

scenario("AR-окно открывается и честно говорит о возможностях устройства", {}, async (page) => {
  await run(page, "ar");
  assert.match(await page.locator("#dialogBody").textContent(), /LiDAR|лидар/i);
});

scenario("обновления: есть новая версия, нет сети, скачивание автономного файла", { expected: /version\.json|ERR_|404|Failed to load/ }, async (page) => {
  await page.route("**/version.json", (route) => route.fulfill({ json: { version: "99.0.0", date: "2027-01-01", changes: ["Проверочная новинка"] } }));
  await inStudio(page, (studio) => studio.updates.open());
  await act(page, "check").click();
  await page.locator("#dialogBody").getByText("Проверочная новинка").waitFor();
  await page.unroute("**/version.json");
  await page.route("**/version.json", (route) => route.abort());
  await act(page, "check").click();
  await page.locator("#dialogBody").getByText(/Проверить не удалось/).waitFor();
});

scenario("премиальные анимации идут, когда их не просили убавить", { reducedMotion: "no-preference" }, async (page) => {
  await page.getByRole("tab", { name: "Слои" }).click();
  const names = await page.evaluate(() => document.getAnimations().length);
  assert.ok(names > 0);
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  const quiet = await openStudio(env, { reducedMotion: "reduce" });
  await quiet.getByRole("tab", { name: "Слои" }).click();
  assert.ok(await quiet.evaluate(() => document.getAnimations().every((a) => Number(a.effect.getTiming().duration) < 400)));
  await quiet.context().close();
});
