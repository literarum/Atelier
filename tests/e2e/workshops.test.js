/** Мастерские мебели и столешниц, готовый пример, действия в прогулке. */
import assert from "node:assert/strict";
import { after, before } from "node:test";
import { act, addItem, download, inStudio, launch, loadScene, pickMaterial, project, run, scenarios, selection } from "./helpers.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());

const scenario = scenarios(() => env);
const near = (a, b, tolerance = 0.002) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ≠ ${b}`);
const button = (page, name, value) => page.locator(`#dialog [data-act="${name}"][data-value="${value}"]`).first();
const set = async (page, key, value) => {
  await page.locator(`#set-${key}`).fill(String(value));
  await page.keyboard.press("Tab");
};
const make = (page, kind) => page.locator(`[data-make="${kind}"]`).click();
const confirm = async (page) => {
  await page.locator("#dialogConfirm").click();
  await page.locator("#dialog").waitFor({ state: "hidden" });
};
const chosen = async (page) => {
  const { id } = await selection(page);
  return (await project(page)).objects.find((o) => o.id === id);
};

scenario("столешница: форма, вырез, радиус, материал и чертежи", {}, async (page) => {
  await make(page, "worktop");
  await button(page, "preset", "cornerRight").click();
  await set(page, "w", 2600);
  await page.locator("#set-t").selectOption({ index: 1 });
  // Угол выбирается на чертеже и получает свой радиус.
  await page.locator('#dialog svg [data-point="2"]').click({ force: true });
  await set(page, "r", 60);
  await button(page, "tab", "cuts").click();
  await button(page, "addCut", "sink").click();
  await set(page, "cw", 520);
  await button(page, "tab", "shape").click();
  await pickMaterial(page, page.locator('#dialog [data-action="material"]'), "кварцевый белый", "quartz.white");
  await button(page, "tab", "result").click();
  const svg = await download(page, () => act(page, "svg").click());
  assert.match(svg.body.toString(), /^<\?xml|^<svg/);
  const dxf = await download(page, () => act(page, "dxf").click());
  assert.match(dxf.body.toString(), /SECTION[\s\S]*ENTITIES[\s\S]*EOF/);
  await confirm(page);
  const top = await chosen(page);
  assert.equal(top.shape, "worktop");
  near(top.w, 2.6);
  near(top.worktop.points[2].r, 0.06);
  near(top.worktop.cuts[0].w, 0.52);
});

scenario("столешница: угол тянется мышью, отмена внутри окна возвращает форму", {}, async (page) => {
  await make(page, "worktop");
  await button(page, "preset", "straight").click();
  const width = () => page.locator("#set-w").inputValue().then((v) => Number(v.replace(/\s/g, "")));
  const start = await width();
  await page.locator('#dialog svg [data-side="0"]').dblclick({ force: true });
  assert.equal(await page.locator("#dialog svg [data-point]").count(), 5, "двойное нажатие на сторону добавляет угол");
  const corner = await page.locator('#dialog svg [data-point="3"]').boundingBox();
  const [x, y] = [corner.x + corner.width / 2, corner.y + corner.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y, { steps: 5 });
  await page.mouse.move(x + 80, y + 10, { steps: 5 });
  await page.mouse.up();
  await button(page, "tab", "shape").click();
  const moved = await width();
  assert.ok(moved > start + 100, `${start} → ${moved}`);
  await page.locator('#dialog [data-act="undo"]').click();
  assert.equal(await width(), start);
  await page.locator('#dialog [data-act="undo"]').click();
  assert.equal(await page.locator("#dialog svg [data-point]").count(), 4);
});

scenario("кухня: своя столешница, вырезы и возврат к обычной", {}, async (page) => {
  await addItem(page, "kitchenrun");
  assert.ok(door);
  const open = () => page.locator('#inspectorBody [data-action="worktop"]').click();
  await open();
  await button(page, "tab", "cuts").click();
  const cuts = await page.locator('#dialog [data-act="pick"]').count();
  await button(page, "addCut", "socket").click();
  await confirm(page);
  const kitchen = await chosen(page);
  assert.equal(kitchen.worktop.cuts.length, cuts + 1);
  await open();
  await act(page, "reset").click();
  assert.equal((await chosen(page)).worktop, undefined);
});

scenario("мебель: заготовка, колонка, наполнение, материал, деталировка и свой каталог", {}, async (page) => {
  const start = (await project(page)).objects.length;
  await make(page, "cabinet");
  await button(page, "preset", "wardrobe").click();
  await set(page, "w", 2000);
  await button(page, "tab", "cell").click();
  const columns = await page.locator("#set-column option").count();
  await act(page, "columnAdd").click();
  await page.locator("#set-fill").selectOption("drawers");
  await set(page, "n", 4);
  await button(page, "tab", "look").click();
  await pickMaterial(page, page.locator('#dialog [data-action="material"][data-slot="front"]'), "шпон", "veneer.oak");
  await button(page, "tab", "cut").click();
  const csv = await download(page, () => act(page, "csv").click());
  assert.match(csv.body.toString(), /Боковина|Бок/);
  await button(page, "tab", "body").click();
  await page.locator("#set-name").fill("Шкаф для проверки");
  await confirm(page);
  const cabinet = await chosen(page);
  near(cabinet.w, 2);
  assert.equal(cabinet.build.columns.length, columns + 1);
  assert.ok(cabinet.build.columns.flatMap((c) => c.cells).some((q) => q.fill === "drawers" && q.n === 4));
  await page.locator("#catalogSearch").fill("Шкаф для проверки");
  await page.locator('.card__main[data-custom]:not([data-custom=""])').click();
  assert.equal((await project(page)).objects.length, start + 2);
  await page.locator('#inspectorBody [data-action="cabinet"]').click();
  await set(page, "h", 2100);
  await confirm(page);
  near((await chosen(page)).h, 2.1);
});

scenario("готовый пример: обставлен, проверяется и сохраняется", {}, async (page) => {
  await run(page, "newProject");
  await page.locator('#dialog [data-id="demo"]').click();
  const demo = await project(page);
  assert.ok(demo.objects.length > 40 && demo.rooms.every((r) => r.floor));
  await loadScene(page);
  await run(page, "estimate");
  await page.locator("#dialogBody").getByText(/м²/).first().waitFor();
});

scenario("прогулка: дверь открывается клавишей, лампа зажигается, снимок скачивается", { quality: "low", width: 900, height: 640 }, async (page) => {
  await run(page, "newProject");
  await page.locator('#dialog [data-id="demo"]').click();
  await page.locator('[data-view="scene"]').click();
  await loadScene(page);
  await page.waitForFunction(() => document.querySelector("#sceneLoader").dataset.state !== "loading", null, { timeout: 60000 });
  await page.locator('[data-angle="walk"]').click();
  // Встаём перед распахнутой дверью лицом к проёму.
  const door = await inStudio(page, async ({ scene, store }) => {
    const { pointAt } = await import(new URL("src/services/lines.js", document.baseURI));
    const { camera } = scene.walk;
    for (const o of store.data.openings.filter((d) => d.kind === "door")) {
      const [x, y] = pointAt(o, o.at);
      for (const side of [1, -1]) {
        if (!camera.teleport(...pointAt(o, o.at, side))) continue;
        for (let i = 0; i < 10; i++) scene.walk.frame(0.05, performance.now());
        Object.assign(camera, { yaw: Math.atan2(x - camera.x, camera.z - y), pitch: 0 });
        scene.render();
        const open = () => scene.engine.stage.isOpen(`opening:${o.id}`);
        const before = open();
        scene.walk.interact();
        if (open() === before) continue;
        scene.walk.interact();
        return o.id;
      }
    }
    return null;
  });
  const open = () => inStudio(page, ({ scene }, id) => scene.engine.stage.isOpen(`opening:${id}`), door);
  const start = await open();
  await page.locator("#sceneCanvas").focus();
  await page.keyboard.press("e");
  assert.equal(await open(), !start);
  await page.keyboard.press("e");
  assert.equal(await open(), start);
  const lamps = (await project(page)).settings.lamps;
  await page.keyboard.press("l");
  assert.notEqual((await project(page)).settings.lamps, lamps);
  page.setDefaultTimeout(60000);
  const shot = await download(page, () => page.keyboard.press("p"));
  assert.equal(shot.body.subarray(1, 4).toString(), "PNG");
});
