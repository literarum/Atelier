/** AR в браузере: сеанс WebXR идёт в эмуляторе IWER, где вместо комнаты — ровный пол на нулевой высоте. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before } from "node:test";
import { BROWSER, inStudio, launch, loadScene, project, scenarios } from "./helpers.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());
const scenario = scenarios(() => env);
const EYE = [0.3, 1.5, 0.4];

async function phone(page) {
  await page.evaluate(await readFile(new URL("../../node_modules/iwer/build/iwer.min.js", import.meta.url), "utf8"));
  await page.evaluate(() => {
    const device = new globalThis.IWER.XRDevice(globalThis.IWER.metaQuest3);
    device.installRuntime({ forceInstall: true });
    globalThis.phone = device;
    const inner = Object.getOwnPropertySymbols(device).map((key) => device[key]).find((value) => value && "interactionMode" in value);
    const nothing = () => {};
    const floor = (m) => {
      const forward = [-m[8], -m[9], -m[10]];
      if (forward[1] >= -0.01) return [];
      const t = -m[13] / forward[1];
      return [new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, m[12] + forward[0] * t, 0, m[14] + forward[2] * t, 1])];
    };
    inner.sem = { environmentCanvas: document.createElement("canvas"), render: nothing, trackedPlanes: new Set(), trackedMeshes: new Set(), computeHitTestResults: floor };
  });
}
/** Навести телефон с высоты роста в точку пола и коснуться экрана. */
async function touch(page, x, z) {
  await page.evaluate(([eye, at]) => {
    const look = [at[0] - eye[0], -eye[1], at[1] - eye[2]];
    const [yaw, pitch] = [Math.atan2(-look[0], -look[2]) / 2, Math.asin(look[1] / Math.hypot(...look)) / 2];
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    globalThis.phone.position.set(...eye);
    globalThis.phone.quaternion.set(cy * sp, sy * cp, -sy * sp, cy * cp);
  }, [EYE, [x, z]]);
  await page.waitForTimeout(400);
  await inStudio(page, (studio) => studio.ar.session.tap());
}
const press = (page, name) => page.locator(`#arHud [data-act=${name}]`).evaluate((el) => el.click());

scenario("обмер камерой: повёрнутая комната и дрожащая рука дают прямоугольник верного размера", { skip: BROWSER !== "chromium" }, async (page) => {
  await phone(page);
  const { rooms, settings } = await project(page);
  await inStudio(page, (studio) => studio.ar.open());
  await page.locator("#dialog [data-act=measure]").click();
  await page.locator("#arHud").getByText("в первом углу").waitFor();
  const [c, s] = [Math.cos(0.3), Math.sin(0.3)];
  const corners = [[0.012, -0.015], [3.429, 0.011], [3.406, 2.881], [-0.008, 2.858]];
  for (const [x, z] of corners) await touch(page, x * c - z * s - 1.2, x * s + z * c - 1);
  await press(page, "undo");
  assert.equal(await inStudio(page, (studio) => studio.ar.session.points.length), 3);
  await touch(page, corners[3][0] * c - corners[3][1] * s - 1.2, corners[3][0] * s + corners[3][1] * c - 1);
  await press(page, "close");
  await page.locator("#arHud").waitFor({ state: "hidden" });
  const after = (await project(page)).rooms;
  assert.equal(after.length, rooms.length + 1);
  const { w, d } = after.at(-1);
  // Размер в проекте считается по осям стен.
  const [clearW, clearD] = [w - settings.wallThickness, d - settings.wallThickness];
  assert.ok(Math.abs(clearW - 3.42) < 0.05 && Math.abs(clearD - 2.87) < 0.05, `${clearW} × ${clearD}`);
});

scenario("предмет через камеру встаёт на пол в точку касания лицом к человеку, поворачивается и переставляется", { quality: "low", skip: BROWSER !== "chromium" }, async (page) => {
  await phone(page);
  await inStudio(page, (studio) => studio.edits.addObject("sofa"));
  await inStudio(page, (studio) => studio.ar.open());
  await page.locator("#dialog [data-act=prepare]").click();
  await page.locator("#dialog [data-act=place]").click();
  await page.locator("#arHud").waitFor();
  await page.waitForFunction(() => document.querySelector("#arHud [data-act=stop]"));
  const holder = () => inStudio(page, ({ ar: { session } }) => {
    session.holder.updateMatrixWorld(true);
    const low = [Infinity, Infinity, Infinity];
    const high = low.map((v) => -v);
    session.holder.traverse((node) => {
      if (!node.isMesh) return;
      const { position } = node.geometry.attributes;
      const m = node.matrixWorld.elements;
      for (let i = 0; i < position.count; i++) {
        const v = [position.getX(i), position.getY(i), position.getZ(i)];
        for (let k = 0; k < 3; k++) {
          const p = m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k];
          low[k] = Math.min(low[k], p);
          high[k] = Math.max(high[k], p);
        }
      }
    });
    return { shown: session.holder.visible, at: session.holder.position.toArray(), turn: session.holder.rotation.y, bottom: low[1], height: high[1] - low[1] };
  });
  assert.equal((await holder()).shown, false, "до касания предмета нет");
  await touch(page, -0.5, -1.6);
  const first = await holder();
  assert.ok(first.shown && Math.hypot(first.at[0] + 0.5, first.at[2] + 1.6) < 0.02, String(first.at));
  // Высота считается от уровня глаз в начале сеанса, поэтому пол сравнивается с точкой касания.
  assert.ok(Math.abs(first.bottom - first.at[1]) < 0.002, `низ на высоте ${first.bottom}`);
  assert.ok(Math.abs(first.height - 0.79) < 0.02, `высота ${first.height}`);
  assert.ok(Math.abs(first.turn - Math.atan2(EYE[0] + 0.5, EYE[2] + 1.6)) < 0.03, `поворот ${first.turn}`);
  await press(page, "right");
  assert.ok(Math.abs((await holder()).turn - first.turn + Math.PI / 12) < 1e-6);
  await touch(page, 1, -2);
  const second = await holder();
  assert.ok(Math.hypot(second.at[0] - 1, second.at[2] + 2) < 0.02, String(second.at));
  await press(page, "stop");
  await page.locator("#arHud").waitFor({ state: "hidden" });
});

scenario("оболочка для iPhone: кнопка лидара шлёт запрос приложению, полученный скан открывается планом", {}, async (page) => {
  await page.evaluate(() => {
    globalThis.sent = [];
    // В Safari объект webkit уже есть, поэтому обработчик добавляется к нему.
    Object.defineProperty(globalThis, "webkit", { configurable: true, value: { messageHandlers: { atelier: { postMessage: (m) => globalThis.sent.push(m) } } } });
    globalThis.atelierShell = { lidar: true };
  });
  await inStudio(page, (studio) => studio.ar.open());
  await page.locator("#dialog [data-act=lidar]").click();
  assert.deepEqual(await page.evaluate(() => globalThis.sent), [{ action: "scan" }]);
  await page.locator("#dialog").waitFor({ state: "hidden" });
  const answer = (detail) => page.evaluate((d) => globalThis.dispatchEvent(new CustomEvent("atelier:scan", { detail: d })), detail);
  await answer({ error: "скан отменён" });
  await page.getByText("Скан не получен: скан отменён").first().waitFor();
  const wall = (x, z, turned, w) => ({ transform: turned ? [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, x, 0, z, 1] : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1], dimensions: [w, 2.7, 0], category: { wall: {} } });
  const room = { walls: [wall(2, 0, false, 4), wall(2, 3, false, 4), wall(0, 1.5, true, 3), wall(4, 1.5, true, 3)], doors: [], windows: [], openings: [], objects: [] };
  await answer({ json: JSON.stringify({ rooms: [room] }) });
  await page.locator("#dialog").getByRole("button", { name: "Открыть" }).click();
  await page.locator("#dialog").waitFor({ state: "hidden" });
  const { rooms, settings } = await project(page);
  assert.equal(rooms.length, 1);
  assert.ok(Math.abs(rooms[0].w - 4 - settings.wallThickness) < 0.02, String(rooms[0].w));
});

scenario("файл AR собирается из полных моделей, даже если предмет виден издалека", { quality: "low", skip: BROWSER !== "chromium" }, async (page) => {
  await inStudio(page, (studio) => studio.edits.addObject("washer"));
  await loadScene(page);
  const made = await inStudio(page, async (studio) => {
    const engine = await studio.sceneHost.whole();
    const { arModel } = await import(new URL("src/components/scene/scene-module.js", document.baseURI).href);
    const items = [...engine.stage.items.values()];
    const entry = items.at(-1);
    const count = () => {
      const model = arModel(engine, entry.item.id, 1);
      model.dispose();
      return model.triangles;
    };
    const near = count();
    engine.camera.position.set(60, 60, 60);
    const { refine } = await import(new URL("src/components/render/detail.js", document.baseURI).href);
    refine(engine.stage.items, engine.camera, 600, 1000);
    return { far: entry.far, near, after: count(), left: entry.far };
  });
  assert.equal(made.far, true);
  assert.equal(made.after, made.near);
  assert.equal(made.left, false);
});
