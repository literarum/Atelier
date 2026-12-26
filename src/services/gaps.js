/** Точная расстановка: отступы от предмета до стен и соседей и сдвиг на заданный отступ. */
import { parseNumber, round } from "../core/utils.js";
import { footprint } from "./geometry.js";
import { clearances } from "./snapping.js";

/** Стороны на плане: поле панели, подпись, ось и направление. */
const SIDES = Object.freeze([
  { key: "gapLeft", label: "Слева", axis: "x", sign: -1 }, { key: "gapRight", label: "Справа", axis: "x", sign: 1 },
  { key: "gapTop", label: "Сверху по плану", axis: "y", sign: -1 }, { key: "gapBottom", label: "Снизу по плану", axis: "y", sign: 1 },
]);
export const isGap = (field) => SIDES.some(({ key }) => key === field);

/** Отступы предмета в метрах. mode «wall» — только до стен, иначе и до соседней мебели. Ноль, если предмет стоит вплотную. */
export function gapsOf(o, data, mode = "wall") {
  const box = footprint(o);
  const found = clearances(box, mode === "wall" ? { ...data, objects: [] } : data, new Set([o.id]), 0);
  return SIDES.map((side) => {
    const line = found.find((l) => (side.axis === "x" ? l.y1 === l.y2 && Math.sign(l.x2 - l.x1 || side.sign) : l.x1 === l.x2 && Math.sign(l.y2 - l.y1 || side.sign)) === side.sign && l.axis === side.axis);
    return { ...side, value: line ? line.distance : null };
  });
}
/** Двигает предмет так, чтобы отступ с этой стороны стал ровно таким. */
export function setGap(project, o, field, raw) {
  if (o.locked) throw Error("Сначала снимите закрепление");
  const side = gapsOf(o, project).find(({ key }) => key === field);
  if (side.value === null) throw Error("С этой стороны нет стены");
  const want = parseNumber(raw);
  if (want < 0) throw Error("Отступ не может быть отрицательным");
  o[side.axis] = round(o[side.axis] + side.sign * (side.value - want));
}
