/** Масштабирование модели по известному размеру и сдвиг общей границы помещений. */
import { LIMITS } from "../core/constants.js";
import { deep, finite, round } from "../core/utils.js";
import { markEstimated } from "./openings.js";
import { projectValid } from "./validation.js";

const validFactor = (n) => finite(n) && n >= 0.2 && n <= 5;

export function calibratedData(data, actual, model, actualY = actual, modelY = model) {
  const fx = actual / model;
  const fy = actualY / modelY;
  if (!validFactor(fx) || !validFactor(fy)) throw Error("Коэффициенты вне диапазона 0,2–5");
  const next = deep(data);
  const previous = next.meta?.calibration || {};
  const totalX = (previous.factorX ?? previous.factor ?? 1) * fx;
  const totalY = (previous.factorY ?? previous.factor ?? 1) * fy;
  if (!validFactor(totalX) || !validFactor(totalY)) throw Error("Суммарный коэффициент вне диапазона");

  const mul = (value, factor) => round(value * factor, 6);
  const scale = (item, keys, factor) => {
    for (const key of keys) item[key] = mul(item[key], factor);
  };
  for (const r of next.rooms) {
    // Масштабируем обе грани, а не ширину: иначе округление развело бы соседние стены.
    const right = mul(r.x + r.w, fx);
    const bottom = mul(r.y + r.d, fy);
    scale(r, ["x"], fx);
    scale(r, ["y"], fy);
    r.w = round(right - r.x, 6);
    r.d = round(bottom - r.y, 6);
  }
  for (const o of next.openings) {
    const [along, across] = o.axis === "h" ? [fx, fy] : [fy, fx];
    scale(o, ["coord"], across);
    scale(o, ["at", "width"], along);
    if (o.kind === "door" && o.leafWidth !== undefined) scale(o, ["leafWidth"], along);
    markEstimated(o);
  }
  for (const item of next.objects) {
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

/** Одновременно двигает все стороны помещений, лежащие на координате `from`, и их проёмы. */
export function shiftBoundary(data, axis, from, to) {
  if (![from, to].every(finite) || !["x", "y"].includes(axis) || Math.abs(to) > LIMITS.coordinate) {
    throw Error("Некорректная координата");
  }
  const next = deep(data);
  const size = axis === "x" ? "w" : "d";
  const wallAxis = axis === "x" ? "v" : "h";
  const same = (a, b) => Math.abs(a - b) < 0.0001;
  let changed = 0;
  for (const r of next.rooms) {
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
  if (!changed) throw Error("Не найдено совпадающих границ");
  for (const o of next.openings) {
    if (o.axis === wallAxis && same(o.coord, from)) {
      o.coord = to;
      markEstimated(o);
    }
  }
  next.meta = { ...next.meta, scaleStatus: "user-adjusted-estimate" };
  return projectValid(next);
}

/** Координаты границ помещений, доступные для сдвига. */
export function boundaryCoordinates(rooms, axis) {
  const size = axis === "x" ? "w" : "d";
  const values = rooms.flatMap((r) => [round(r[axis], 6), round(r[axis] + r[size], 6)]);
  return [...new Set(values)].sort((a, b) => a - b);
}
