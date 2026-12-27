/** Порча каждого поля проекта: данные либо отклоняются, либо безопасны для всех расчётов и панелей. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { overviewPanel } from "../../src/components/inspector/panels.js";
import { objectPanel, openingPanel, pointPanel } from "../../src/components/inspector/item-panels.js";
import { roomPanel, wallPanel } from "../../src/components/inspector/space-panels.js";
import { buildSceneMesh } from "../../src/components/scene/scene-mesh.js";
import { TEMPLATES } from "../../src/data/templates.js";
import { diagnose } from "../../src/services/diagnostics.js";
import { svgSheet } from "../../src/components/plan/print-sheet.js";
import { dxfFile } from "../../src/services/drawing.js";
import { autoCabinet } from "../../src/services/cabinet-auto.js";
import { placeFromCatalog } from "../../src/services/editing.js";
import { checkComfort } from "../../src/services/ergonomics.js";
import { budgetCsv } from "../../src/services/budget-files.js";
import { costOf } from "../../src/services/cost.js";
import { estimate } from "../../src/services/estimate.js";
import { setCabinet, setWorktop } from "../../src/services/finishing.js";
import { furnish } from "../../src/services/furnish.js";
import { presetWorktop } from "../../src/services/worktop.js";
import { renovationReport } from "../../src/services/renovation.js";
import { scheduleCsv } from "../../src/services/schedule.js";
import { applySurvey, clearSize, contourByDiagonals } from "../../src/services/survey.js";
import { newPoint, pointCandidate } from "../../src/services/utilities.js";
import { parseProject } from "../../src/services/validation.js";
import { allWalls } from "../../src/services/walls.js";

/** Панелям от документа нужен только адрес спрайта с иконками. */
globalThis.document ??= { documentElement: { dataset: {} } };
const HOSTILE = [undefined, null, "", "<img src=x onerror=alert(1)>", -1, 1e300, true, [], {}, [null], "__proto__"];

function placed(data, type) {
  const { object } = placeFromCatalog(data, type);
  data.objects.push(object);
  return object;
}
function richProject() {
  let data = parseProject(JSON.stringify(TEMPLATES.find((t) => t.id === "two").create()));
  const room = data.rooms[0];
  data.objects.push(placeFromCatalog(data, "kitchenrun").object);
  data.points.push({ ...newPoint(pointCandidate("socket", room.x + 0.1, room.y + 1, data).point), note: "у окна" });
  setWorktop(placed(data, "top_sinkhob"), presetWorktop("sinkhob"));
  const size = { w: 0.8, d: 0.4, h: 0.9 };
  setCabinet(placed(data, "dresser"), { build: autoCabinet({ auto: "dresser" }, size), size, mats: { front: { id: "enamelmatt.sage", color: "#8fa58c" } } });
  const free = allWalls(data)[0];
  data.walls.push({ ...free, note: "стык", material: "brick", bearing: "yes", thickness: 0.2 });
  Object.assign(room, {
    floor: "beton60.warm", lay: { layout: "brick2", angle: 45, joint: 0.002, grout: "#cccccc", shift: [0.1, 0.1] }, finish: { type: "paint", color: "#ffffff" },
    ceiling: { type: "stretchmatt.white", color: "#ffffff" }, plinth: "high", cornice: "cove", plinthMaterial: "chipwood.oak",
  });
  data.openings[0].mats = { main: "chipwood.oak" };
  Object.assign(data.settings, { sun: true, lamps: true });
  data.budget = {
    limit: 900000, level: "high", reserve: 5, adjust: 3, prepare: ["walls", "screed", "strip"], off: ["decor"], norms: { paintLayers: 3 }, rates: { "m:beton60": { price: 1200, link: "https://example.com/", note: "партия", pack: 1.44 } },
    lines: { "extra:e1": { price: 900 }, "object:gone": { paid: 500, name: "Старый стол", section: "furniture", kind: "goods" }, [`object:${data.objects[0].id}`]: { status: "ordered", paid: 100, qty: 2 } },
    extra: [{ id: "e1", name: "Доставка", section: "other", room: "", kind: "work", qty: 1, unit: "шт." }],
  };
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
  diagnose(data);
  checkComfort(data);
  estimate(data, {});
  budgetCsv(costOf(data), new Map());
  renovationReport(data);
  scheduleCsv(data);
  dxfFile(data);
  data.objects.map(furnish);
  const markup = [svgSheet(data, { page: "plan", sheet: [297, 210], scale: 100, number: 1, count: 1 }, (text) => text.length * 32), overviewPanel(data), ...data.rooms.map((r) => roomPanel(r, data)),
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
