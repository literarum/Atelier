/** AR в браузере: сеанс WebXR идёт в эмуляторе IWER, где вместо комнаты — ровный пол на нулевой высоте. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before } from "node:test";
import { BROWSER, inStudio, launch, project, scenarios } from "./helpers.js";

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
