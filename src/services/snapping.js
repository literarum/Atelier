/** Притягивание предмета к стенам и соседям и расстояния до ближайших препятствий. */
import { round } from "../core/utils.js";
import { isFlat } from "../data/catalog.js";
import { corners, footprint } from "./geometry.js";
import { boxOf } from "./polygon.js";
import { blocksDoor } from "./occupancy.js";
import { activeWalls, wallBox, wallThickness } from "./walls.js";

const wallRects = (data) => activeWalls(data).filter((w) => w.axis !== "s").map((w) => ({
  ...boxOf(corners(wallBox(w, w.start, w.end, wallThickness(w, data.settings)))), axis: w.axis,
}));
const overlaps = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) > 0.01;

/**
 * Поправка к положению габарита box, чтобы он встал вплотную к стене или в линию с соседом.
 * @returns {{dx, dy, guides: {x1,y1,x2,y2}[]}}
 */
export function snapBox(box, data, ignored, magnet) {
  const walls = wallRects(data);
  const neighbours = data.objects.filter((o) => !ignored.has(o.id) && !isFlat(o)).map(footprint);
  const axis = (key, size, other, otherSize) => {
    const [low, high, middle] = [box[key], box[key] + box[size], box[key] + box[size] / 2];
    const targets = [];
    const add = (line, own, source, priority) => targets.push({ shift: line - own, line, source, priority });
    for (const w of walls) {
      if (!overlaps(box[other], box[other] + box[otherSize], w[other], w[other] + w[otherSize])) continue;
      add(w[key] + w[size], low, w, 0);
      add(w[key], high, w, 0);
    }
    for (const n of neighbours) {
      for (const own of [low, high]) for (const line of [n[key], n[key] + n[size]]) add(line, own, n, 1);
      add(n[key] + n[size] / 2, middle, n, 2);
    }
    return targets.filter((t) => Math.abs(t.shift) <= magnet)
      .sort((a, b) => a.priority - b.priority || Math.abs(a.shift) - Math.abs(b.shift))[0];
  };
  const x = axis("x", "w", "y", "d");
  const y = axis("y", "d", "x", "w");
  const guides = [];
  const moved = { ...box, x: box.x + (x?.shift ?? 0), y: box.y + (y?.shift ?? 0) };
  if (x?.priority) guides.push({ x1: x.line, x2: x.line, y1: Math.min(moved.y, x.source.y), y2: Math.max(moved.y + box.d, x.source.y + x.source.d) });
  if (y?.priority) guides.push({ y1: y.line, y2: y.line, x1: Math.min(moved.x, y.source.x), x2: Math.max(moved.x + box.w, y.source.x + y.source.w) });
  return { dx: x?.shift, dy: y?.shift, guides };
}

/** Свободное расстояние от габарита до ближайшей стены или предмета в четыре стороны. least — с какого зазора считать, что он есть. */
export function clearances(box, data, ignored, least = 0.005) {
  const obstacles = [...wallRects(data), ...data.objects.filter((o) => !ignored.has(o.id) && blocksDoor(o)).map(footprint)];
  const [cx, cy] = [box.x + box.w / 2, box.y + box.d / 2];
  const ray = (key, size, other, otherSize, center, sign) => {
    const from = sign > 0 ? box[key] + box[size] : box[key];
    const distances = obstacles
      .filter((o) => o[other] < center && o[other] + o[otherSize] > center)
      .map((o) => (sign > 0 ? o[key] - from : from - o[key] - o[size]))
      .filter((d) => (least ? d > least : d > -0.02));
    const distance = Math.max(Math.min(...distances), least ? -Infinity : 0);
    return Number.isFinite(distance) ? { from, to: from + sign * distance, distance: round(distance) } : null;
  };
  return [
    ...[-1, 1].map((sign) => ({ hit: ray("x", "w", "y", "d", cy, sign), axis: "x", at: cy })),
    ...[-1, 1].map((sign) => ({ hit: ray("y", "d", "x", "w", cx, sign), axis: "y", at: cx })),
  ].filter((r) => r.hit).map(({ hit, axis, at }) => (axis === "x"
    ? { axis, x1: hit.from, x2: hit.to, y1: at, y2: at, distance: hit.distance }
    : { axis, x1: at, x2: at, y1: hit.from, y2: hit.to, distance: hit.distance }));
}
