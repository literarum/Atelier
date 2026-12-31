/** Точные размеры, инструменты конструкций, слои, балконный блок, шторы и защита несохранённого. */
import assert from "node:assert/strict";
import { after, before } from "node:test";
import { addItem, clickPlan, dragPlan, inStudio, launch, project, scenarios, selection } from "./helpers.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());

const scenario = scenarios(() => env);
const near = (a, b, tolerance = 0.002) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ≠ ${b}`);
const chosen = async (page) => {
  const { id } = await selection(page);
  return (await project(page)).objects.find((o) => o.id === id);
};
/** Конструкции лежат в списке «Ещё»: в строке их видно только на широком экране. */
const tool = async (page, name) => {
  await page.locator("#toolMore").click();
  await page.locator(`#toolMenu [data-build="${name}"]`).click();
};
const action = (page, name) => page.locator(`[data-action="${name}"]:visible`).first();
const type = async (page, key, value) => {
  await page.locator(`#size-${key}`).fill(String(value));
  await page.keyboard.press("Tab");
};
const confirm = async (page) => {
  await page.locator("#dialogConfirm").click();
  await page.locator("#dialog").waitFor({ state: "hidden" });
};

scenario("размер предмета вводится числом: пропорции сохраняются или отключаются", {}, async (page) => {
  await addItem(page, "sofa");
  const before = await chosen(page);
  await action(page, "size").click();
  await type(page, "w", before.w * 1.2);
  await confirm(page);
  const grown = await chosen(page);
  near(grown.w, before.w * 1.2);
  near(grown.d / before.d, grown.w / before.w, 0.004);
  near(grown.h / before.h, grown.w / before.w, 0.004);
  await action(page, "size").click();
  await page.locator("#sizeLock").uncheck({ force: true });
  await type(page, "d", before.d);
  await confirm(page);
  const free = await chosen(page);
  near(free.d, before.d);
  near(free.w, grown.w);
  await page.getByRole("button", { name: "Отменить" }).click();
  near((await chosen(page)).d, grown.d);
});

scenario("комната и квартира целиком меняют размер по числам", {}, async (page) => {
  const outer = ({ rooms }) => Math.max(...rooms.map((r) => r.x + r.w)) - Math.min(...rooms.map((r) => r.x));
  const start = await project(page);
  await clickPlan(page, 4.5, 3.9);
  assert.equal((await selection(page)).id, "r-living");
  await action(page, "size").click();
  await page.locator("#sizeLock").uncheck({ force: true });
  await type(page, "w", 3.45);
  await confirm(page);
  const wider = await project(page);
  near(wider.rooms.find((r) => r.id === "r-living").w, 3.45);
  near(outer(wider) - outer(start), 0.5);
  near(wider.rooms.find((r) => r.id === "r-hall").w, 3.18);
  await page.getByRole("button", { name: "Отменить" }).click();
  near(outer(await project(page)), outer(start));
});

scenario("инструменты конструкций: проём, арка, короб и вентканал ставятся на план", {}, async (page) => {
  const count = async () => { const p = await project(page); return [p.openings.length, p.objects.length]; };
  const [openings, objects] = await count();
  await tool(page, "opening");
  await clickPlan(page, 3.02, 2.4);
  assert.deepEqual(await count(), [openings + 1, objects]);
  await tool(page, "arch");
  assert.ok(await page.locator("#toolOptions select option").count() > 3, "у арки есть выбор вида");
  await tool(page, "shaft");
  await dragPlan(page, [0.4, 0.4], [1, 0.9]);
  const shaft = (await project(page)).objects.at(-1);
  near(shaft.w * shaft.d, 0.3, 0.12);
  await tool(page, "duct");
  await clickPlan(page, 8.6, 0.4);
  const [doors, things] = await count();
  assert.equal(doors, openings + 1);
  assert.ok(things >= objects + 2, String(things));
});

scenario("свой набор слоёв запоминается и возвращается", {}, async (page) => {
  await page.locator("#layersTab").click();
  const first = page.locator('#layersPanel [data-act="see"]').first();
  const layers = () => inStudio(page, ({ store }) => JSON.stringify(store.data.settings.layers ?? {}));
  await first.click();
  const mine = await layers();
  await page.locator("#layerSetName").fill("Для электрика");
  await page.locator('#layersPanel [data-act="keep"]').click();
  await page.locator('#layersPanel [data-act="see"]').first().click();
  assert.notEqual(await layers(), mine);
  await page.locator('#layersPanel [data-act="own"]').click();
  assert.equal(await layers(), mine);
});

scenario("шторы раздвигаются и задёргиваются из панели свойств", {}, async (page) => {
  await addItem(page, "curtain_ceiling");
  const cover = () => page.locator("#control-cover").inputValue().then(Number);
  await action(page, "curtainsClose").click();
  const shut = await cover();
  await action(page, "curtainsOpen").click();
  assert.ok(shut > (await cover()) + 20, `${shut} и ${await cover()}`);
});

scenario("закрытие окна с правками спрашивает: вернуться, сохранить или отказаться", {}, async (page) => {
  await addItem(page, "sofa");
  const { w } = await chosen(page);
  const guard = page.locator("#dialog .dialog__guard");
  await action(page, "size").click();
  await page.keyboard.press("Escape");
  await page.locator("#dialog").waitFor({ state: "hidden" });
  await action(page, "size").click();
  await type(page, "w", w * 1.1);
  await page.keyboard.press("Escape");
  await guard.waitFor({ state: "visible" });
  await guard.locator('[data-act="stay"]').click();
  assert.equal(await guard.isVisible(), false);
  await page.keyboard.press("Escape");
  await guard.locator('[data-act="drop"]').click();
  await page.locator("#dialog").waitFor({ state: "hidden" });
  near((await chosen(page)).w, w);
  await action(page, "size").click();
  await type(page, "w", w * 1.1);
  await page.keyboard.press("Escape");
  await guard.locator('[data-act="save"]').click();
  await page.locator("#dialog").waitFor({ state: "hidden" });
  near((await chosen(page)).w, w * 1.1);
});

scenario("балконный блок: схема, секция, вид снаружи и изнутри", {}, async (page) => {
  const sections = async () => (await project(page)).openings.find((o) => o.sections)?.sections;
  await tool(page, "balcony");
  await clickPlan(page, 0, 1.7);
  if (!(await sections())) assert.fail("блок не встал на стену");
  const n = (await sections()).length;
  await action(page, "glazing").click();
  const button = (name, value) => page.locator(`#dialog [data-act="${name}"]${value ? `[data-value="${value}"]` : ""}`).first();
  await button("side", "out").click();
  await button("side", "in").click();
  await button("tab", "section").click();
  await button("add", "right").click();
  await confirm(page);
  assert.equal((await sections()).length, n + 1);
});
