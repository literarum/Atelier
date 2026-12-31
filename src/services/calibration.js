/** Масштабирование модели по известному размеру и сдвиг общей границы помещений. */
import { LIMITS } from "../core/constants.js";
import { deep, finite, round } from "../core/utils.js";
import { outline } from "./geometry.js";
import { endpoints, frame, lineFields, lineOf, openingCenter, project } from "./lines.js";
import { markEstimated } from "./openings.js";
import { reshape, setPoints } from "./reshape.js";
import { projectValid } from "./validation.js";

const validFactor = (n) => finite(n) && n >= 0.2 && n <= 5;

const mul = (value, factor) => round(value * factor, 6);
const scale = (item, keys, factor) => {
  for (const key of keys) item[key] = mul(item[key], factor);
};
function scaleRoom(r, fx, fy) {
  if (r.points) {
    setPoints(r, r.points.map(([x, y]) => [mul(x, fx), mul(y, fy)]));
    return;
  }
  // Масштабируем обе грани, а не ширину: иначе округление развело бы соседние стены.
  const right = mul(r.x + r.w, fx);
  const bottom = mul(r.y + r.d, fy);
  scale(r, ["x"], fx);
  scale(r, ["y"], fy);
  r.w = round(right - r.x, 6);
  r.d = round(bottom - r.y, 6);
}
/** Проём в прямой стене: along — множитель вдоль неё, across — поперёк. */
function scaleStraight(o, along, across) {
  scale(o, ["coord"], across);
  scale(o, ["at", "width"], along);
  if (o.kind === "door" && o.leafWidth !== undefined) scale(o, ["leafWidth"], along);
  markEstimated(o);
}

export function calibratedData(data, actual, model, actualY = actual, modelY = model) {
  const fx = actual / model;
  const fy = actualY / modelY;
  if (!validFactor(fx) || !validFactor(fy)) throw Error("Коэффициенты вне диапазона 0,2–5");
  const next = deep(data);
  const previous = next.meta?.calibration || {};
  const totalX = (previous.factorX ?? previous.factor ?? 1) * fx;
  const totalY = (previous.factorY ?? previous.factor ?? 1) * fy;
  if (!validFactor(totalX) || !validFactor(totalY)) throw Error("Суммарный коэффициент вне диапазона");

  next.rooms.forEach((r) => scaleRoom(r, fx, fy));
  const scaled = ([x, y]) => [x * fx, y * fy];
  for (const w of next.walls ?? []) {
    const line = lineOf(...endpoints(w).map(scaled));
    delete w.angle;
    Object.assign(w, lineFields(line));
  }
  for (const o of next.openings) {
    if (o.axis === "s") scaleSlanted(o, scaled);
    else scaleStraight(o, ...(o.axis === "h" ? [fx, fy] : [fy, fx]));
  }
  for (const item of [...next.objects, ...(next.points ?? []), ...(next.comments ?? [])]) {
    scale(item, ["x"], fx);
    scale(item, ["y"], fy);
  }
  for (const a of next.annotations) {
    scale(a, ["x1", "x2"], fx);
    scale(a, ["y1", "y2"], fy);
  }
  next.meta = {
    ...next.meta,
    scaleStatus: "user-calibrated-estimate",
    calibration: { factor: totalX, factorX: totalX, factorY: totalY, actual, model, actualY, modelY, at: new Date().toISOString() },
  };
  return projectValid(next);
}

/** При разных коэффициентах X и Y наклонная стена меняет угол, поэтому проём пересчитывается по двум точкам. */
function scaleSlanted(o, scaled) {
  const [x, y] = openingCenter(o);
  const [ux, uy] = frame(o).along;
  const [a, b] = [scaled([x - (ux * o.width) / 2, y - (uy * o.width) / 2]), scaled([x + (ux * o.width) / 2, y + (uy * o.width) / 2])];
  const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const line = lineOf(a, b);
  if (o.leafWidth !== undefined) o.leafWidth = round((o.leafWidth * width) / o.width, 6);
  delete o.angle;
  Object.assign(o, { axis: line.axis, coord: round(line.coord, 6), ...(line.axis === "s" && { angle: line.angle }), width: round(width, 6) });
  o.at = round(project(o, ...scaled([x, y])).along, 6);
  markEstimated(o);
}

/** Одновременно двигает все стороны помещений, лежащие на координате `from`, и их проёмы. */
export function shiftBoundary(data, axis, from, to) {
  if (![from, to].every(finite) || !["x", "y"].includes(axis) || Math.abs(to) > LIMITS.coordinate) {
    throw Error("Некорректная координата");
  }
  const next = deep(data);
  const size = axis === "x" ? "w" : "d";
  const same = (a, b) => Math.abs(a - b) < 0.0001;
  let changed = 0;
  reshape(next, (rooms) => {
    for (const r of rooms) {
      if (r.points) {
        const index = axis === "x" ? 0 : 1;
        if (!r.points.some((p) => same(p[index], from))) continue;
        setPoints(r, r.points.map((p) => p.with(index, same(p[index], from) ? to : p[index])));
        changed++;
        continue;
      }
      const low = r[axis];
      const high = low + r[size];
      const a = same(low, from) ? to : low;
      const b = same(high, from) ? to : high;
      if (a === low && b === high) continue;
      if (b - a < LIMITS.minRoomSide) throw Error("Граница сделает помещение слишком узким или инвертирует его");
      r[axis] = round(a, 6);
      r[size] = round(b - a, 6);
      changed++;
    }
  });
  if (!changed) throw Error("Не найдено совпадающих границ");
  next.meta = { ...next.meta, scaleStatus: "user-adjusted-estimate" };
  return projectValid(next);
}

/** Координаты границ помещений, доступные для сдвига. */
export function boundaryCoordinates(rooms, axis) {
  const index = axis === "x" ? 0 : 1;
  const values = rooms.flatMap((r) => outline(r).map((p) => round(p[index], 6)));
  return [...new Set(values)].sort((a, b) => a - b);
}
