/** Порча каждого поля проекта: данные либо отклоняются, либо безопасны для всех расчётов и панелей. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { overviewPanel } from "../../src/components/inspector/panels.js";
import { objectPanel, openingPanel, pointPanel } from "../../src/components/inspector/item-panels.js";
import { roomPanel, wallPanel } from "../../src/components/inspector/space-panels.js";
import { buildSceneMesh } from "../../src/components/scene/scene-mesh.js";
import { sceneLight } from "../../src/components/scene/lighting.js";
import { TEMPLATES } from "../../src/data/templates.js";
import { diagnose } from "../../src/services/diagnostics.js";
import { dxfFile, svgFile } from "../../src/services/drawing.js";
import { placeFromCatalog } from "../../src/services/editing.js";
import { checkComfort } from "../../src/services/ergonomics.js";
import { estimate } from "../../src/services/estimate.js";
import { renovationReport } from "../../src/services/renovation.js";
import { scheduleCsv } from "../../src/services/schedule.js";
import { applySurvey, clearSize, contourByDiagonals } from "../../src/services/survey.js";
import { newPoint, pointCandidate } from "../../src/services/utilities.js";
import { parseProject } from "../../src/services/validation.js";
import { allWalls } from "../../src/services/walls.js";

/** Панелям от документа нужен только адрес спрайта с иконками. */
globalThis.document ??= { documentElement: { dataset: {} } };
const HOSTILE = [undefined, null, "", "<img src=x onerror=alert(1)>", -1, 1e300, true, [], {}, [null], "__proto__"];

function richProject() {
  let data = parseProject(JSON.stringify(TEMPLATES.find((t) => t.id === "two").create()));
  const room = data.rooms[0];
  data.objects.push(placeFromCatalog(data, "kitchenrun").object);
  data.points.push({ ...newPoint(pointCandidate("socket", room.x + 0.1, room.y + 1, data).point), note: "у окна" });
  const free = allWalls(data)[0];
  data.walls.push({ ...free, note: "стык", material: "brick", bearing: "yes", thickness: 0.2 });
  Object.assign(room, { floor: "laminate", finish: { type: "paint", color: "#ffffff" } });
  Object.assign(data.settings, { sun: true, lamps: true });
  const { w, d } = clearSize(room, data);
  data = applySurvey(data, room.id, contourByDiagonals([w, d, w, d], [Math.hypot(w, d)]));
  return parseProject(JSON.stringify(data));
}

function* fields(value, path = []) {
  if (path.length) yield path;
  if (value && typeof value === "object") for (const key of Object.keys(value).slice(0, Array.isArray(value) ? 2 : Infinity)) yield* fields(value[key], [...path, key]);
}
function useEverything(data) {
  buildSceneMesh(data, null, {});
  sceneLight(data);
  diagnose(data);
  checkComfort(data);
  estimate(data, {});
  renovationReport(data);
  scheduleCsv(data);
  dxfFile(data);
  const markup = [svgFile(data), overviewPanel(data), ...data.rooms.map((r) => roomPanel(r, data)),
    ...allWalls(data).map((w) => wallPanel(w, data)), ...data.openings.map((o) => openingPanel(o, data)), ...data.objects.map((o) => objectPanel(o, data)), ...data.points.map((p) => pointPanel(p, data))].join("");
  assert.ok(!markup.includes("<img src=x"), "разметка из данных попала на страницу");
}

test("испорченное поле не роняет расчёты, 3D и панели", () => {
  const source = richProject();
  useEverything(source);
  const crashes = [];
  let accepted = 0;
  for (const path of fields(source)) for (const bad of HOSTILE) {
    const copy = structuredClone(source);
    const parent = path.slice(0, -1).reduce((value, key) => value[key], copy);
    if (bad === undefined) delete parent[path.at(-1)];
    else parent[path.at(-1)] = bad;
    let project;
    try {
      project = parseProject(JSON.stringify(copy));
    } catch (error) {
      if (error instanceof TypeError || error instanceof RangeError) crashes.push(`${path.join(".")} = ${JSON.stringify(bad)}: проверка упала: ${error.message}`);
      continue;
    }
    accepted++;
    try {
      useEverything(project);
    } catch (error) {
      crashes.push(`${path.join(".")} = ${JSON.stringify(bad)}: ${error.message}`);
    }
  }
  assert.ok(accepted > 50, "проверка отклонила почти всё, сценарий ничего не проверил");
  assert.deepEqual(crashes, []);
});
