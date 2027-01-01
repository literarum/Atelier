/** Работа с планом мышью, касаниями и клавиатурой. */
import assert from "node:assert/strict";
import { after, before } from "node:test";
import { addItem, BROWSER, clickPlan, dragPlan, inStudio, launch, loadScene, NO_TOUCH, planPoint, project, scenarios, selection } from "./helpers.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());

const scenario = scenarios(() => env);

scenario("мебель добавляется, перетаскивается и возвращается отменой", {}, async (page) => {
  const before = (await project(page)).objects.length;
  await addItem(page, "sofa");
  let objects = (await project(page)).objects;
  assert.equal(objects.length, before + 1);
  const sofa = objects.at(-1);
  assert.equal((await selection(page)).id, sofa.id);
  await dragPlan(page, [sofa.x, sofa.y], [sofa.x + 0.5, sofa.y + 0.7]);
  const moved = (await project(page)).objects.at(-1);
  assert.ok(Math.abs(moved.x - sofa.x - 0.5) < 0.15 && Math.abs(moved.y - sofa.y - 0.7) < 0.15, JSON.stringify([sofa, moved]));
  await page.getByRole("button", { name: "Отменить" }).click();
  objects = (await project(page)).objects;
  assert.equal(objects.at(-1).x, sofa.x);
  await page.getByRole("button", { name: "Повторить" }).click();
  assert.equal((await project(page)).objects.at(-1).x, moved.x);
});

scenario("ковёр, растение и лампа попадают в гостиную", {}, async (page) => {
  for (const type of ["rug", "plant"]) await addItem(page, type);
  assert.match(await page.locator("#toast").textContent(), /Гостиная/);
});

scenario("комната рисуется протягиванием и двумя нажатиями", {}, async (page) => {
  const count = async () => (await project(page)).rooms.length;
  const start = await count();
  await page.getByRole("button", { name: "Отдалить план" }).click({ clickCount: 2 });
  await page.keyboard.press("r");
  await dragPlan(page, [10.5, 0], [12.5, 2]);
  assert.equal(await count(), start + 1);
  assert.equal(await page.locator('.tool[data-tool="select"]').getAttribute("aria-pressed"), "true");
  await page.keyboard.press("r");
  await clickPlan(page, 10.5, 3);
  await clickPlan(page, 12.5, 5);
  assert.equal(await count(), start + 2);
  await page.keyboard.press("r");
  await clickPlan(page, 10.5, 6);
  await page.keyboard.press("Escape");
  assert.equal(await count(), start + 2, "Esc отменяет начатую комнату");
});

scenario("дверь ставится на стену, а мимо стены показывается причина", {}, async (page) => {
  const count = async () => (await project(page)).openings.length;
  const start = await count();
  await page.keyboard.press("w");
  await clickPlan(page, 0, 4.7);
  assert.equal(await count(), start + 1);
  assert.equal((await selection(page)).kind, "opening");
  await page.keyboard.press("d");
  await clickPlan(page, 1.5, 1.8);
  assert.equal(await count(), start + 1);
  assert.notEqual(await page.locator("#toast").textContent(), "");
});

scenario("размер ставится двумя нажатиями и правится числом", {}, async (page) => {
  await page.keyboard.press("m");
  await clickPlan(page, 0.5, 0.5);
  await clickPlan(page, 2.5, 0.5);
  const [line] = (await project(page)).annotations;
  assert.ok(Math.abs(line.x2 - line.x1 - 2) < 0.15);
  await page.getByLabel("X2, м").fill("3");
  await page.keyboard.press("Tab");
  assert.equal((await project(page)).annotations[0].x2, 3);
});

scenario("горячие клавиши работают в русской раскладке", {}, async (page) => {
  const press = (key, code, modifiers = {}) =>
    page.evaluate(([k, c, m]) => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: k, code: c, bubbles: true, cancelable: true, ...m })), [key, code, modifiers]);
  const active = () => page.locator('.tool[aria-pressed="true"]').getAttribute("data-tool");
  await press("к", "KeyR");
  assert.equal(await active(), "room");
  await press("м", "KeyV");
  assert.equal(await active(), "select");
  const start = (await project(page)).objects.length;
  await addItem(page, "chair");
  await press("я", "KeyZ", { ctrlKey: true });
  assert.equal((await project(page)).objects.length, start);
  await press("Я", "KeyZ", { ctrlKey: true, shiftKey: true });
  assert.equal((await project(page)).objects.length, start + 1);
});

scenario("план доступен с клавиатуры: стрелки двигают предмет, серия — одна отмена", {}, async (page) => {
  await addItem(page, "chair");
  const chair = (await project(page)).objects.at(-1);
  await page.locator("#planCanvas").focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  const { grid } = (await project(page)).settings;
  assert.ok(Math.abs((await project(page)).objects.at(-1).y - chair.y - 2 * grid) < 1e-6);
  await page.keyboard.press("Control+z");
  assert.equal((await project(page)).objects.at(-1).y, chair.y);
  await page.keyboard.press("Delete");
  assert.ok(!(await project(page)).objects.some((o) => o.id === chair.id));
});

scenario("фокус не теряется после правки поля и удаления", {}, async (page) => {
  await page.locator("#inspectorBody").getByRole("button", { name: /Спальня/ }).click();
  await page.getByLabel("Название").fill("Кабинет");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.dataset.action), "survey", "фокус на следующем элементе, а не потерян");
  assert.equal(await page.locator("#inspectorTitle").textContent(), "Кабинет");
  await page.getByRole("button", { name: "К обзору" }).click();
  await page.locator('[data-kind="object"]').first().click();
  await page.locator("#inspectorBody").getByRole("button", { name: "Удалить" }).click();
  assert.equal(await page.evaluate(() => document.activeElement.id), "inspectorTitle");
});

scenario("удаление помещения спрашивает подтверждение, Esc закрывает окно", {}, async (page) => {
  const start = (await project(page)).rooms.length;
  await page.locator("#inspectorBody").getByRole("button", { name: /Кладовая/ }).click();
  await page.getByRole("button", { name: "Удалить помещение" }).click();
  await page.keyboard.press("Escape");
  assert.equal((await project(page)).rooms.length, start);
  await page.getByRole("button", { name: "Удалить помещение" }).click();
  await page.locator("#dialogConfirm").click();
  assert.equal((await project(page)).rooms.length, start - 1);
});

scenario("окна с координатами заменяют рисование", {}, async (page) => {
  const start = await project(page);
  await page.getByRole("button", { name: "Помещение по размерам" }).click();
  await page.locator("#roomX").fill("1");
  await page.locator("#dialogConfirm").click();
  assert.match(await page.locator("#dialogError").textContent(), /пересека/i);
  await page.locator("#roomX").fill("20");
  await page.locator("#dialogConfirm").click();
  assert.equal((await project(page)).rooms.length, start.rooms.length + 1);
  await page.getByRole("button", { name: "К обзору" }).click();
  await page.getByRole("button", { name: "Размер по координатам" }).click();
  await page.locator("#dialogConfirm").click();
  assert.match(await page.locator("#dialogError").textContent(), /Заполните/);
  for (const [id, value] of [["measureX1", 0], ["measureY1", 0], ["measureX2", 3], ["measureY2", 4]]) await page.locator(`#${id}`).fill(String(value));
  await page.keyboard.press("Enter");
  assert.equal((await project(page)).annotations.length, 1);
  await page.getByRole("button", { name: "К обзору" }).click();
  await page.getByRole("button", { name: "Дверь или окно по координатам" }).click();
  await page.locator("#openingKind").selectOption("window");
  await page.locator("#openingX").fill("0");
  await page.locator("#openingY").fill("4.7");
  await page.locator("#dialogConfirm").click();
  assert.equal((await project(page)).openings.length, start.openings.length + 1);
});

scenario("калибровка и сдвиг границы меняют план", {}, async (page) => {
  const width = async () => Math.max(...(await project(page)).rooms.map((r) => r.x + r.w));
  const start = await width();
  await page.getByRole("button", { name: "Калибровать по обмеру" }).click();
  await page.locator("#calModel").fill("1");
  await page.locator("#calActual").fill("1.1");
  await page.locator("#dialogConfirm").click();
  assert.ok(Math.abs((await width()) - start * 1.1) < 0.01);
  await page.getByRole("button", { name: "Отменить" }).click();
  await page.getByRole("button", { name: "Сдвинуть общую границу" }).click();
  const from = Number(await page.locator("#boundaryFrom option").nth(1).getAttribute("value"));
  await page.locator("#boundaryFrom").selectOption(String(from));
  await page.locator("#boundaryTo").fill(String(from + 0.1));
  await page.locator("#dialogConfirm").click();
  assert.ok((await project(page)).rooms.some((r) => Math.abs(r.x + r.w - from - 0.1) < 1e-6));
});

scenario("масштаб не сбрасывается при изменении окна, горизонтальное колесо не зумит", {}, async (page) => {
  const scale = () => inStudio(page, ({ plan }) => plan.camera.scale);
  await page.getByRole("button", { name: "Приблизить план" }).click();
  const zoomed = await scale();
  await page.setViewportSize({ width: 1300, height: 820 });
  await page.waitForTimeout(100);
  assert.equal(await scale(), zoomed);
  const p = await planPoint(page, 3, 3);
  await page.mouse.move(p.x, p.y);
  await page.mouse.wheel(120, 0);
  assert.equal(await scale(), zoomed);
  await page.mouse.wheel(0, -240);
  await page.waitForTimeout(50);
  assert.ok((await scale()) > zoomed);
});

scenario("в 3D камера вращается, а нажатие выделяет предмет", { quality: "low", width: 900, height: 640 }, async (page) => {
  await loadScene(page);
  const yaw = () => inStudio(page, ({ scene }) => scene.camera.yaw);
  const start = await yaw();
  const box = await page.locator("#sceneCanvas").boundingBox();
  await page.mouse.move(box.x + 60, box.y + 60);
  await page.mouse.down();
  await page.mouse.move(box.x + 160, box.y + 60, { steps: 4 });
  await page.mouse.up();
  assert.notEqual(await yaw(), start);
  await page.getByRole("button", { name: "Вернуть камеру" }).click();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  assert.ok(await selection(page));
  await page.locator("#sceneCanvas").focus();
  const rested = await yaw();
  await page.keyboard.press("ArrowLeft");
  assert.notEqual(await yaw(), rested);
});

scenario("телефон: свойства открываются снизу и не закрывают выбранное", { width: 375, height: 667, touch: true }, async (page) => {
  const p = await planPoint(page, 8.5, 0.7);
  await page.touchscreen.tap(p.x, p.y);
  assert.ok(await selection(page));
  await page.waitForTimeout(700);
  const sheet = await page.locator("#inspector").boundingBox();
  const target = await planPoint(page, 8.5, 0.7);
  assert.ok(target.y < sheet.y, `предмет ${target.y} должен быть выше панели ${sheet.y}`);
  await page.locator("#inspectorClose").tap();
  await page.locator("#inspector").waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => document.activeElement.id), "inspectorToggle");
});

scenario("телефон: щипок меняет масштаб, палец по пустому месту двигает план", { width: 375, height: 667, touch: true, skip: NO_TOUCH }, async (page) => {
  const camera = () => inStudio(page, ({ plan }) => ({ ...plan.camera }));
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  const start = await camera();
  await touch("touchStart", [100, 200]);
  await touch("touchMove", [140, 180]);
  await touch("touchMove", [160, 170]);
  await touch("touchEnd");
  const panned = await camera();
  assert.equal(panned.scale, start.scale);
  assert.ok(panned.ox > start.ox + 30);
  await touch("touchStart", [150, 300], [220, 300]);
  await touch("touchMove", [120, 300], [250, 300]);
  await touch("touchMove", [90, 300], [280, 300]);
  await touch("touchEnd");
  assert.ok((await camera()).scale > start.scale * 1.5);
  assert.equal(await selection(page), null);
});

scenario("без мыши: стена выбирается списком, сдвигается стрелками, выбор объявляется", {}, async (page) => {
  const before = (await project(page)).rooms.find((r) => r.name === "Спальня");
  await page.locator("#inspectorBody").getByRole("button", { name: /Спальня/ }).press("Enter");
  assert.match(await page.locator("#liveRegion").textContent(), /Выбрано: Спальня/);
  await page.locator("#inspectorBody").getByRole("button", { name: /К помещению «Кладовая»/ }).press("Enter");
  assert.match(await page.locator("#liveRegion").textContent(), /Внутренняя стена/);
  await page.locator("#planCanvas").focus();
  await page.keyboard.press("ArrowDown");
  assert.ok((await project(page)).rooms.find((r) => r.id === before.id).d > before.d);
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+a");
  assert.match(await page.locator("#liveRegion").textContent(), /Выбрано предметов: 5/);
});

scenario("рамка помещения в 3D одна и лежит по полу при любом виде, потолке и размере окна", { quality: "low", width: 900, height: 640 }, async (page) => {
  await loadScene(page);
  const room = await inStudio(page, ({ store }) => store.data.rooms.find((r) => r.name === "Гостиная").id);
  await inStudio(page, (studio, id) => studio.select({ kind: "room", id }), room);
  const sizes = [[1100, 640], [760, 700], [1000, 560]];
  const looks = [["corner", { ceiling: false, cutaway: true }], ["top", { ceiling: false, cutaway: true }], ["room", { ceiling: true, cutaway: true }], ["corner", { ceiling: true, cutaway: false }]];
  for (const [n, [view, settings]] of looks.entries()) {
    const [width, height] = sizes[n % sizes.length];
    await page.setViewportSize({ width, height });
    const { far, near, count } = await inStudio(page, async ({ scene, store }, { view, settings, id }) => {
      const { clearOutline } = await import(new URL("src/services/survey.js", document.baseURI));
      const { floorLevel } = await import(new URL("src/services/zones.js", document.baseURI));
      store.commit((project) => void Object.assign(project.settings, settings));
      scene.show(view);
      const pause = (ms) => new Promise((done) => setTimeout(done, ms));
      await pause(900);
      scene.render({});
      const { canvas, engine: { camera } } = scene;
      const copy = Object.assign(document.createElement("canvas"), { width: canvas.width, height: canvas.height });
      const ctx = copy.getContext("2d");
      ctx.drawImage(canvas, 0, 0);
      const { data } = ctx.getImageData(0, 0, copy.width, copy.height);
      const target = store.data.rooms.find((r) => r.id === id);
      const corner = clearOutline(target, store.data).map(([x, y]) => {
        const p = camera.position.clone().set(x, floorLevel(target), y).project(camera);
        return [((p.x + 1) / 2) * copy.width, ((1 - p.y) / 2) * copy.height];
      });
      const away = (x, y) => Math.min(...corner.map(([ax, ay], i) => {
        const [bx, by] = corner[(i + 1) % corner.length];
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
        return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
      }));
      const ratio = copy.width / canvas.clientWidth;
      const found = { far: 0, near: 0, count: 0 };
      for (let y = 0; y < copy.height; y++) for (let x = 0; x < copy.width; x++) {
        const k = 4 * (y * copy.width + x);
        if (data[k + 2] - data[k] < 90) continue;
        found.count++;
        found[away(x + 0.5, y + 0.5) < 4 * ratio ? "near" : "far"]++;
      }
      return found;
    }, { view, settings, id: room });
    assert.ok(near > 100, `${view}: рамка видна (${near})`);
    assert.ok(far <= count * 0.02, `${view}: вне контура пола ${far} точек из ${count}`);
  }
});

scenario("миллиметры, поворот и сторона открывания: поля свойств меняют проект и 3D точно", { quality: "low", skip: BROWSER !== "chromium" }, async (page) => {
  await addItem(page, "fridge");
  const { id } = await selection(page);
  const field = async (name, value) => {
    const input = page.locator(`#inspector [data-field="${name}"]`).first();
    await input.fill(String(value));
    await input.press("Enter");
  };
  await field("x", 4.137);
  await field("y", 2.463);
  await field("rotation", 37);
  const saved = async () => (await project(page)).objects.find((o) => o.id === id);
  const placed = await saved();
  assert.deepEqual([placed.x, placed.y, placed.rotation], [4.137, 2.463, 37]);
  await loadScene(page);
  const shown = () => inStudio(page, ({ scene }, key) => {
    const m = [...scene.engine.stage.items.values()].find((e) => e.item.id === key).holder;
    m.updateMatrixWorld(true);
    let side = 0;
    m.traverse((n) => { if (n.isMesh && !side) side = Math.sign(n.matrixWorld.determinant()); });
    return { at: [m.matrixWorld.elements[12], m.matrixWorld.elements[14]], side };
  }, id);
  const first = await shown();
  assert.ok(Math.abs(first.at[0] - 4.137) < 1e-4 && Math.abs(first.at[1] - 2.463) < 1e-4, String(first.at));
  await page.locator('#inspector [data-control="mirror"]').evaluate((el) => el.click());
  assert.equal((await saved()).mirror, true);
  await loadScene(page);
  await page.waitForTimeout(300);
  assert.equal((await shown()).side, -first.side, "в 3D дверца открывается в другую сторону");
});
