/**
 * Плоская геометрия.
 * Прямоугольник помещения — {x, y, w, d} от левого верхнего угла;
 * предмет — {x, y, w, d, rotation} от центра, поворот в градусах.
 * Помещение произвольной формы дополнительно хранит points; x, y, w, d тогда — его габарит.
 */
import { WALL } from "../core/constants.js";
import { sum } from "../core/utils.js";
import { clipConvex, overlapArea, pointInside, signedArea } from "./polygon.js";

/** Контур помещения: вершины по часовой стрелке на экране. */
export const outline = (r) => r.points ?? [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.d], [r.x, r.y + r.d]];
const TOUCH_AREA = 0.002;
export const roomsOverlap = (a, b) =>
  intersects(a, b) && (!(a.points || b.points) || overlapArea(outline(a), outline(b)) > TOUCH_AREA);

export const intersects = (a, b, tol = WALL.epsilon) =>
  a.x < b.x + b.w - tol && a.x + a.w > b.x + tol && a.y < b.y + b.d - tol && a.y + a.d > b.y + tol;

export const contains = (rect, x, y) =>
  rect.points ? pointInside(rect.points, x, y) : x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.d;

/** Осевой габарит повёрнутого предмета. */
export function footprint(o) {
  const angle = (o.rotation * Math.PI) / 180;
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  const w = o.w * c + o.d * s;
  const d = o.w * s + o.d * c;
  return { x: o.x - w / 2, y: o.y - d / 2, w, d };
}

export function bounds(rooms) {
  if (!rooms.length) return { x: 0, y: 0, w: 8, d: 6 };
  const x = Math.min(...rooms.map((r) => r.x));
  const y = Math.min(...rooms.map((r) => r.y));
  return {
    x,
    y,
    w: Math.max(...rooms.map((r) => r.x + r.w)) - x,
    d: Math.max(...rooms.map((r) => r.y + r.d)) - y,
  };
}

export function corners(o) {
  const angle = (o.rotation * Math.PI) / 180;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [
    o.x + (x * o.w) / 2 * c - (y * o.d) / 2 * s,
    o.y + (x * o.w) / 2 * s + (y * o.d) / 2 * c,
  ]);
}

export const polyArea = (points) => Math.abs(signedArea(points));

/** Отсечение выпуклого многоугольника прямоугольником (Сазерленд — Ходжман). */
export function clipRect(polygon, r) {
  const edges = [[0, r.x, 1], [0, r.x + r.w, -1], [1, r.y, 1], [1, r.y + r.d, -1]];
  let poly = polygon;
  for (const [axis, value, sign] of edges) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const da = (a[axis] - value) * sign;
      const db = (b[axis] - value) * sign;
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
    }
    poly = out;
  }
  return poly;
}

/** Предмет целиком стоит на полу, даже если пол составлен из нескольких прямоугольников. */
export function insideUnion(o, rooms) {
  const box = corners(o);
  return sum(rooms, (r) => polyArea(r.points ? clipConvex(r.points, box) : clipRect(box, r))) >= o.w * o.d - 0.0001;
}

/** Пересечение выпуклых многоугольников по теореме о разделяющей оси. */
export function polysOverlap(A, B, tol = 0) {
  for (const polygon of [A, B]) {
    for (let i = 0; i < polygon.length; i++) {
      const next = polygon[(i + 1) % polygon.length];
      const dx = next[0] - polygon[i][0];
      const dy = next[1] - polygon[i][1];
      const length = Math.hypot(dx, dy);
      if (length < 1e-9) continue;
      const project = (points) => points.map((p) => (p[0] * -dy + p[1] * dx) / length);
      const a = project(A);
      const b = project(B);
      const overlap = Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b));
      if (overlap <= tol) return false;
    }
  }
  return true;
}
export const obbOverlap = (a, b, tol = 0) => polysOverlap(corners(a), corners(b), tol);

/** Расстояние от точки до повёрнутого прямоугольника; внутри — ноль. */
export function distanceToBox(o, x, y) {
  const angle = (-o.rotation * Math.PI) / 180;
  const [dx, dy] = [x - o.x, y - o.y];
  const lx = Math.abs(dx * Math.cos(angle) - dy * Math.sin(angle)) - o.w / 2;
  const ly = Math.abs(dx * Math.sin(angle) + dy * Math.cos(angle)) - o.d / 2;
  return Math.hypot(Math.max(0, lx), Math.max(0, ly));
}
