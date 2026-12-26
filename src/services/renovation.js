/** Перепланировка: объёмы сноса и возведения и напоминания о том, что нужно проверить. */
import { sum } from "../core/utils.js";
import { WALL_MATERIALS } from "../data/materials.js";
import { openingName } from "./openings.js";
import { allWalls, clearFloor, onWall, wallThickness } from "./walls.js";

const materialName = new Map(WALL_MATERIALS);

export function renovationReport(data) {
  const { wallHeight } = data.settings;
  const rows = (status) => allWalls(data).filter((w) => w.status === status && !w.balconyExterior).map((w) => {
    const length = w.end - w.start;
    const holes = sum(data.openings.filter((o) => !o.status && onWall(o, w)), (o) => o.width * o.height);
    const area = Math.max(0, length * wallHeight - holes);
    return { id: w.id, length, area, volume: area * wallThickness(w, data.settings), material: materialName.get(w.material ?? ""), bearing: w.bearing };
  });
  const openings = (status) => data.openings.filter((o) => o.status === status).map((o) => ({ id: o.id, name: openingName(o), width: o.width, height: o.height, bearing: bearingUnder(data, o) }));
  const phase = (name) => clearFloor({ ...data, settings: { ...data.settings, phase: name } });
  const report = {
    demolish: rows("demolish"), build: rows("new"), close: openings("demolish"), cut: openings("new"),
    before: phase("before"), after: phase("after"),
  };
  return { ...report, empty: !report.demolish.length && !report.build.length && !report.close.length && !report.cut.length, warnings: warnings(report) };
}
const bearingUnder = (data, o) => allWalls(data).find((w) => onWall(o, w))?.bearing;

function warnings({ demolish, cut }) {
  const list = [];
  if (demolish.some((w) => w.bearing === "yes")) list.push("Отмечен снос несущей стены. Не выполняйте его без проекта и обследования конструкций.");
  if (cut.some((o) => o.bearing === "yes")) list.push("Новый проём прорезается в несущей стене: нужен проект с расчётом усиления.");
  if ([...demolish, ...cut].some((item) => !item.bearing)) list.push("Для части стен не указано, несущие они или нет. Это определяет проектировщик, а не редактор.");
  return list;
}
