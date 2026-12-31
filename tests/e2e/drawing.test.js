/** Черчение и обмер: форма комнат, стены, проёмы, подложка, сети, материалы. */
import assert from "node:assert/strict";
import { after, before } from "node:test";
import { act, addItem, clickPlan, dragPlan, emptyProject, inStudio, launch, loadScene, pickMaterial, planPoint, project, run, scenarios, selection, toast } from "./helpers.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());
const scenario = scenarios(() => env);
const near = (a, b, tolerance = 0.06) => assert.ok(Math.abs(a - b) < tolerance, `${a} ≈ ${b}`);

scenario("обмер рулеткой создаёт комнату с размерами между стенами", {}, async (page) => {
  await emptyProject(page);
  await run(page, "survey");
  await page.locator("#surveyName").fill("Детская");
  for (const [i, length] of ["4", "3", "4", "3"].entries()) await page.locator(`#wall-${i}`).fill(length);
  await page.waitForFunction(() => /12,00 м²/.test(document.querySelector("#surveyPreview").textContent));
  await page.locator("#dialogConfirm").click();
  const [room] = (await project(page)).rooms;
  assert.equal(room.name, "Детская");
  await page.locator("#inspectorBody").getByText("4,00 × 3,00 м").waitFor();
});

scenario("обмер Г-образной комнаты сообщает о невязке", {}, async (page) => {
  await emptyProject(page);
  await run(page, "survey");
  await act(page, "add").click();
  await act(page, "add").click();
  const walls = [["5", "right"], ["2", "right"], ["2", "left"], ["2", "right"], ["3.02", "right"], ["4", "right"]];
  for (const [i, [length, turn]] of walls.entries()) {
    await page.locator(`#wall-${i}`).fill(length);
    await page.locator(`#turn-${i}`).selectOption(turn);
  }
  await page.waitForFunction(() => /Невязка/.test(document.querySelector("#surveyPreview").textContent));
  await page.locator("#dialogConfirm").click();
  assert.equal((await project(page)).rooms[0].points.length, 6);
});

scenario("комната по точкам: углы ставятся, двигаются и добавляются", {}, async (page) => {
  await emptyProject(page);
  await page.keyboard.press("p");
  for (const [x, y] of [[0, 1], [4, 1], [5, 3], [0, 4]]) await clickPlan(page, x, y);
  await page.getByRole("button", { name: "Замкнуть" }).click();
  let [room] = (await project(page)).rooms;
  assert.equal(room.points.length, 4);
  await clickPlan(page, 1.5, 2.2);
  const [px, py] = room.points[2];
  await dragPlan(page, [px, py], [px + 0.5, py + 0.5]);
  [room] = (await project(page)).rooms;
  near(room.points[2][0], px + 0.5, 0.11);
  await dragPlan(page, [2, 1], [2, 0.6]);
  [room] = (await project(page)).rooms;
  assert.equal(room.points.length, 5, "точка посередине стороны добавляет угол");
  await page.getByRole("button", { name: "Удалить угол 2", exact: true }).click();
  assert.equal((await project(page)).rooms[0].points.length, 4);
});

scenario("запоздалая потеря захвата от прошлого нажатия не гасит новое", {}, async (page) => {
  await emptyProject(page);
  await page.keyboard.press("p");
  for (const [x, y] of [[0, 1], [4, 1], [5, 3], [0, 4]]) {
    const p = await planPoint(page, x, y);
    await page.mouse.move(p.x, p.y);
    await inStudio(page, ({ plan: { canvas } }) => canvas.addEventListener("pointerdown", ({ pointerId }) =>
      setTimeout(() => canvas.dispatchEvent(new PointerEvent("lostpointercapture", { pointerId }))), { once: true }));
    await page.mouse.down();
    await page.waitForTimeout(40);
    await page.mouse.up();
  }
  await page.getByRole("button", { name: "Замкнуть" }).click();
  assert.equal((await project(page)).rooms[0].points.length, 4);
});

scenario("выбранная стена перетаскивается, соседи меняют размер", {}, async (page) => {
  const before = await project(page);
  const bedroom = before.rooms.find((r) => r.name === "Спальня");
  const edge = bedroom.x + bedroom.w;
  const [x, y] = [edge, bedroom.y + bedroom.d - 0.5];
  await clickPlan(page, x, y);
  assert.equal((await selection(page)).kind, "wall");
  await dragPlan(page, [x, y], [x - 0.3, y]);
  const after = await project(page);
  const moved = after.rooms.find((r) => r.id === bedroom.id);
  near(moved.x + moved.w, edge - 0.3, 0.06);
  const living = after.rooms.find((r) => r.name === "Гостиная");
  near(living.x, edge - 0.3, 0.06);
  await page.keyboard.press("Control+z");
  assert.deepEqual((await project(page)).rooms, before.rooms, "перетаскивание — одна отмена");
});

scenario("перегородка: толщина, материал, снос и ведомость", {}, async (page) => {
  await page.keyboard.press("l");
  await clickPlan(page, 3.6, 4);
  await clickPlan(page, 5, 4);
  const [wall] = (await project(page)).walls;
  assert.ok(wall.free);
  await page.getByLabel("Толщина, м").fill("0.1");
  await page.keyboard.press("Tab");
  await page.getByLabel("Материал").selectOption("drywall");
  await page.getByLabel("Перепланировка").selectOption("new");
  const changed = (await project(page)).walls[0];
  assert.deepEqual([changed.thickness, changed.material, changed.status], [0.1, "drywall", "new"]);
  await page.locator("#planCanvas").press("Escape");
  await clickPlan(page, 0.5, 3.43);
  assert.equal((await selection(page)).kind, "wall");
  await page.getByLabel("Несущая").selectOption("yes");
  await page.getByLabel("Перепланировка").selectOption("demolish");
  await page.getByText(/Несущую стену нельзя сносить/).waitFor();
  await run(page, "renovation");
  await page.locator("#dialog").getByText("Снести").first().waitFor();
  await page.locator("#dialog").getByText("Возвести").first().waitFor();
  await page.locator("#dialog").getByRole("button", { name: "Было" }).click();
  assert.equal((await project(page)).settings.phase, "before");
});

scenario("виды проёмов: раздвижная дверь, арка, двустворчатое окно", {}, async (page) => {
  await page.keyboard.press("d");
  await page.getByLabel("Вид двери").selectOption("sliding");
  await clickPlan(page, 0.6, 3.32);
  let opening = (await project(page)).openings.at(-1);
  assert.equal(opening.style, "sliding", await toast(page));
  await page.locator("#control-style").selectOption("arch");
  opening = (await project(page)).openings.at(-1);
  assert.equal(opening.style, "arch");
  await page.keyboard.press("w");
  await page.getByLabel("Вид окна").selectOption("casement2");
  await clickPlan(page, 0, 1.6);
  assert.equal((await project(page)).openings.at(-1).style, "casement2");
});

scenario("точки сетей ставятся серией и попадают в ведомость", {}, async (page) => {
  await page.keyboard.press("u");
  await clickPlan(page, 1, 0.1);
  await clickPlan(page, 2, 3.2);
  await page.getByLabel("Вид точки").selectOption("light");
  await clickPlan(page, 1.5, 1.6);
  const { points } = await project(page);
  assert.deepEqual(points.map((p) => p.kind), ["socket", "socket", "light"]);
  await run(page, "pointSchedule");
  await page.locator("#dialog").getByText("Светильник").first().waitFor();
});

scenario("объединение комнат и разделение зоны", {}, async (page) => {
  const start = (await project(page)).rooms;
  await page.locator("#inspectorBody").getByRole("button", { name: /Кладовая/ }).click();
  await page.getByLabel("Объединить с соседним").selectOption({ label: "Спальня" });
  const merged = (await project(page)).rooms;
  assert.ok(merged.length < start.length || merged.some((r) => r.part || r.zone), JSON.stringify(merged.map((r) => [r.name, r.zone])));
  await page.keyboard.press("Control+z");
  assert.equal((await project(page)).rooms.length, start.length);
});

scenario("материалы пола и стен меняют проект и смету", {}, async (page) => {
  await page.locator("#inspectorBody").getByRole("button", { name: /Гостиная/ }).click();
  const row = (target) => page.locator(`#inspectorBody [data-action="material"][data-target="${target}"]`);
  await pickMaterial(page, row("floor"), "ламинат дуб", "laminateboard.oak");
  await pickMaterial(page, row("finish"), "обои", "paperplain.linen");
  await pickMaterial(page, row("ceiling"), "матовая краска", "paintmatt.milk");
  await clickPlan(page, 1, 1);
  const [wall] = await inStudio(page, async ({ store }) => {
    const { allWalls } = await import(new URL("src/services/walls.js", document.baseURI));
    return allWalls(store.data).filter((w) => !w.exterior).slice(0, 1);
  });
  await inStudio(page, (studio, id) => studio.select({ kind: "wall", id }), wall.id);
  await pickMaterial(page, row("finishB"), "ригельный", "brickstretch.cream");
  assert.ok((await project(page)).walls.some((w) => w.finishB?.type === "brickstretch.cream"));
  await run(page, "estimate");
  const body = page.locator("#dialogBody");
  for (const name of [/Ламинат/, /Обои/, /кирпич/i]) await body.getByText(name).first().waitFor();
  await page.locator("#paintLayers").fill("3");
  await page.keyboard.press("Tab");
  await body.getByText(/слоёв: 3/).waitFor();
});

scenario("свой чертёж: загрузка, масштаб по двум точкам, сдвиг", {}, async (page) => {
  await emptyProject(page);
  const image = Buffer.from(await page.evaluate(() => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 800, height: 600 });
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 800, 600);
    ctx.strokeRect(100, 100, 600, 400);
    return canvas.toDataURL("image/jpeg").split(",")[1];
  }), "base64");
  await page.locator("#imageInput").setInputFiles({ name: "plan.jpg", mimeType: "image/jpeg", buffer: image });
  await act(page, "scale").click();
  const { underlay } = await project(page);
  const at = (px, py) => [underlay.x + px * underlay.scale, underlay.y + py * underlay.scale];
  await clickPlan(page, ...at(100, 100));
  await clickPlan(page, ...at(700, 100));
  await page.locator("#underlayLength").fill("6");
  await page.locator("#underlayAxis").selectOption("h");
  await page.locator("#dialogConfirm").click();
  const scaled = (await project(page)).underlay;
  near(scaled.scale * 600, 6, 0.05);
  await run(page, "underlay");
  await act(page, "move").click();
  await page.locator("#dialog").waitFor({ state: "hidden" });
  await page.waitForFunction(() => !document.getAnimations().some((animation) => animation.playState === "running"));
  await dragPlan(page, [scaled.x + 1, scaled.y + 1], [scaled.x + 2, scaled.y + 1.5]);
  const moved = (await project(page)).underlay;
  near(moved.x - scaled.x, 1, 0.06);
  assert.ok(await inStudio(page, ({ plan }) => Boolean(plan.underlaySrc)));
});

scenario("прогулка: ходьба, стены не пропускают, камера возвращается", { quality: "low", width: 900, height: 640 }, async (page) => {
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await loadScene(page);
  await page.locator('[data-angle="walk"]').click();
  assert.ok(await page.locator("#walkPad").isVisible());
  const eye = () => inStudio(page, ({ scene }) => [...scene.camera.eye]);
  const start = await eye();
  await page.keyboard.down("w");
  // Без видеокарты кадры редкие, поэтому важен сам шаг, а не время.
  for (let end = start; Math.hypot(end[0] - start[0], end[2] - start[2]) <= 0.2; end = await eye()) await page.waitForTimeout(100);
  await page.waitForTimeout(3000);
  await page.keyboard.up("w");
  const stopped = await eye();
  assert.ok(stopped[0] > -0.1 && stopped[0] < 9.3 && stopped[2] > -1.3 && stopped[2] < 5.8, `вышел сквозь стену: ${stopped}`);
  await page.locator('[data-angle="corner"]').click();
  assert.ok(await page.locator("#walkPad").isHidden());
});

scenario("солнце и лампы управляются из панели света", { quality: "low", width: 900, height: 640 }, async (page) => {
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await loadScene(page);
  await page.locator("#lightToggle").click();
  await page.locator("#lightPanel").getByRole("button", { name: "Ясно" }).click();
  await page.locator("#lightPanel").getByText("Лампы").first().click();
  const { settings } = await project(page);
  assert.ok(settings.sky === "clear" && settings.lamps);
});

scenario("поворот на плане ручкой и клавишами", {}, async (page) => {
  await addItem(page, "sofa");
  const id = (await selection(page)).id;
  const sofa = async () => (await project(page)).objects.find((o) => o.id === id);
  const start = (await sofa()).rotation;
  await page.locator("#planCanvas").focus();
  await page.keyboard.press("e");
  assert.equal(((await sofa()).rotation - start + 360) % 360, 15);
  await page.keyboard.press("Shift+Q");
  assert.equal(((await sofa()).rotation - start + 360) % 360, 285);
  await page.keyboard.press("Control+z");
  const o = await sofa();
  assert.equal(o.rotation, start, "серия поворотов — одна отмена");
  const handle = await inStudio(page, async ({ store, plan }) => {
    const { handlesOf } = await import(new URL("src/components/plan/plan-overlays.js", document.baseURI));
    return handlesOf(store.selection, store.selected, 1 / plan.camera.scale).find((h) => h.type === "rotate") ?? null;
  });
  assert.ok(handle, "у выбранного предмета есть ручка поворота");
  const from = Array.isArray(handle) ? handle : [handle.x, handle.y];
  const radius = Math.hypot(from[0] - o.x, from[1] - o.y);
  const angle = Math.atan2(from[1] - o.y, from[0] - o.x) + Math.PI / 2;
  await dragPlan(page, from, [o.x + radius * Math.cos(angle), o.y + radius * Math.sin(angle)]);
  near(((await sofa()).rotation - o.rotation + 360) % 360, 90, 16);
});

scenario("подсказка расстояний видна при перетаскивании, Esc возвращает предмет", {}, async (page) => {
  await addItem(page, "chair");
  const chair = (await project(page)).objects.at(-1);
  const p = await planPoint(page, chair.x, chair.y);
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(p.x + 40, p.y + 30, { steps: 5 });
  assert.ok(await inStudio(page, ({ plan }) => Boolean(plan.distances?.length)));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.deepEqual((await project(page)).objects.at(-1), chair);
});
