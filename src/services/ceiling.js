/**
 * Потолок помещения. Настройки лежат в room.over (общие для зоны):
 * base, drop, edge, k и lm парящего профиля; frame {w, drop, lit} — нижний ярус по периметру;
 * niche {sides, w, d} — ниша под карниз; lines — световые линии; spots — встроенные светильники.
 * Координаты света — от внутреннего угла зоны, поэтому свет переезжает вместе с комнатой.
 */
import { clamp, finite, round, sum } from "../core/utils.js";
import { CATALOG_MAP } from "../data/catalog.js";
import { CEILING_BASES, CEILING_EDGES, LINE_LIMITS, LINE_MAP, NICHE_SIDES, OVER_USUAL } from "../data/ceiling-options.js";
import { bounds, contains } from "./geometry.js";
import { zoneParts } from "./zones.js";

const HUNG = new Set(["pendant", "ceilinglamp"]);
const near = (a, b) => Math.abs(a - b) < 0.03;
const within = (v, min, max) => finite(v) && v >= min && v <= max;
const spot = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => within(n, -60, 60));

export const overOf = (room) => ({ ...OVER_USUAL, lines: [], spots: [], ...room?.over });
export const ceilingHeight = (settings, room) => round(settings.wallHeight - (room?.over ? overOf(room).drop : 0), 4);

const lineValid = (l) => Boolean(l && LINE_MAP.has(l.kind) && Array.isArray(l.points) && l.points.length >= 2 && l.points.length <= LINE_LIMITS.points && l.points.every(spot) &&
  within(l.w, 0.005, 0.4) && within(l.lm, 0, 5000) && within(l.k, 1800, 10000) && (l.closed === undefined || typeof l.closed === "boolean") && (l.off === undefined || typeof l.off === "boolean") &&
    (l.heads === undefined || within(l.heads, 0, 24)));
const spotValid = (s) => Boolean(s && spot([s.x, s.y]) && within(s.r, 0.015, 0.15) && within(s.lm, 0, 5000) && within(s.k, 1800, 10000));
const listed = (list, key) => list.some(([id]) => id === key);
const listValid = (list, max, valid) => Array.isArray(list) && list.length <= max && list.every(valid);
const frameValid = (f) => f === undefined || (within(f.w, 0.05, 1.5) && within(f.drop, 0.02, 0.6));
const nicheValid = (n) => n === undefined || (Array.isArray(n.sides) && n.sides.every((s) => listed(NICHE_SIDES, s)) && within(n.w, 0.05, 0.8) && within(n.d, 0, 1.2));
export function overValid(v) {
  if (v === undefined) return true;
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const o = overOf({ over: v });
  return listed(CEILING_BASES, o.base) && listed(CEILING_EDGES, o.edge) && within(o.drop, 0, 1.2) && within(o.lm, 0, 5000) && within(o.k, 1800, 10000) &&
    listValid(o.lines, LINE_LIMITS.lines, lineValid) && listValid(o.spots, LINE_LIMITS.spots, spotValid) && frameValid(o.frame) && nicheValid(o.niche);
}

/** Внутренний прямоугольник зоны в чистоте: от него считаются свет и ниши. */
export function innerBox(data, room) {
  const box = bounds(zoneParts(data.rooms, room));
  const half = data.settings.wallThickness / 2;
  return { x: box.x + half, y: box.y + half, w: box.w - 2 * half, d: box.d - 2 * half };
}
export const lineLength = ({ points, closed }) => sum(points, (p, i) => {
  const q = points[i + 1] ?? (closed ? points[0] : p);
  return Math.hypot(q[0] - p[0], q[1] - p[1]);
});

const newLine = (kind, points, rest) => ({ kind, points: points.map((p) => p.map((v) => round(v, 3))), w: LINE_MAP.get(kind)[2], lm: 1200, k: 4000, ...rest });
const rect = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
/** Линии готовой схемы для комнаты w × d. */
const SCHEMES = {
  single: (w, d, line) => [line(w >= d ? [[w * 0.12, d / 2], [w * 0.88, d / 2]] : [[w / 2, d * 0.12], [w / 2, d * 0.88]])],
  pair: (w, d, line) => [0.32, 0.68].map((s) => line(w >= d ? [[w * 0.1, d * s], [w * 0.9, d * s]] : [[w * s, d * 0.1], [w * s, d * 0.9]])),
  rows(w, d, line) {
    const n = Math.max(3, Math.min(6, Math.round(Math.max(w, d) / 0.9)));
    return Array.from({ length: n }, (_, i) => (i + 0.5) / n).map((s) => line(w >= d ? [[w * s, d * 0.12], [w * s, d * 0.88]] : [[w * 0.12, d * s], [w * 0.88, d * s]]));
  },
  frame: (w, d, line) => [line(rect(0.5, 0.5, w - 1, d - 1), { closed: true })],
  double: (w, d, line) => [0.35, 0.7].map((m) => line(rect(m, m, w - 2 * m, d - 2 * m), { closed: true })),
  cross: (w, d, line) => [line([[0.1, d / 2], [w - 0.1, d / 2]]), line([[w / 2, 0.1], [w / 2, d - 0.1]])],
  diagonal: (w, d, line) => [line([[0.1, d - 0.1], [w - 0.1, 0.1]])],
  zigzag: (w, d, line) => [line(Array.from({ length: 6 }, (_, i) => [0.3 + ((w - 0.6) * i) / 5, i % 2 ? d * 0.25 : d * 0.75]))],
  corner: (w, d, line) => [line([[0.4, d - 0.2], [0.4, 0.4], [w - 0.2, 0.4]])],
  ring(w, d, line) {
    const r = Math.min(w, d) * 0.3;
    return [line(Array.from({ length: 32 }, (_, i) => [w / 2 + r * Math.cos((i * Math.PI) / 16), d / 2 + r * Math.sin((i * Math.PI) / 16)]), { closed: true })];
  },
  rays: (w, d, line) => [0, 1, 2, 3].map((i) => line([[0.05, 0.05 + (d * i) / 6], [w - 0.05, 0.05 + ((d - 0.1) * (i + 0.6)) / 4]])),
  wall: (w, d, line) => [line(w >= d ? [[0, 0.12], [w, 0.12]] : [[0.12, 0], [0.12, d]])],
};
export const schemeLines = (scheme, { w, d }, kind = "line", rest = {}) => SCHEMES[scheme](w, d, (points, more) => newLine(kind, points, { ...rest, ...more }));
/** Сетка встроенных светильников: n вдоль, m поперёк, крайние — на половине шага от стен. */
export const spotGrid = ({ w, d }, n, m, look) =>
  Array.from({ length: n * m }, (_, i) => ({ x: round((w * ((i % n) + 0.5)) / n, 3), y: round((d * (Math.floor(i / n) + 0.5)) / m, 3), ...look }));

/** Что проверить до заказа. */
export function ceilingWarnings(over, { w, d }, wallHeight) {
  const o = overOf({ over });
  const notes = [];
  const [, name, least] = CEILING_BASES.find(([id]) => id === o.base);
  if (o.drop < least) notes.push(`${name} опускается хотя бы на ${Math.round(least * 1000)} мм: столько занимает профиль с креплением.`);
  const deep = Math.max(0, ...o.lines.map((l) => LINE_MAP.get(l.kind)[3]));
  if (o.lines.length && o.drop < deep) notes.push(`Профилю световых линий нужно около ${Math.round(deep * 1000)} мм до плиты, сейчас ${Math.round(o.drop * 1000)} мм.`);
  if (o.spots.length && o.drop < 0.05) notes.push("Встроенным светильникам обычно нужно от 50 мм до плиты.");
  if (wallHeight - o.drop - (o.frame?.drop ?? 0) < 2.4) notes.push("Потолок получится ниже 2,4 м.");
  if ([...o.lines.flatMap((l) => l.points), ...o.spots.map((s) => [s.x, s.y])].some(([x, y]) => x < -0.01 || y < -0.01 || x > w + 0.01 || y > d + 0.01)) notes.push("Часть света выходит за стены комнаты.");
  return notes;
}
/** Сколько света и профиля в потолке. */
export function ceilingTotals(over) {
  const o = overOf({ over });
  const length = sum(o.lines, lineLength);
  return { length, lumen: sum(o.lines.filter((l) => !l.off), (l) => l.lm * lineLength(l)) + sum(o.spots, (s) => s.lm), corners: sum(o.lines, (l) => l.points.length - (l.closed ? 0 : 2)) };
}

/** Меняет потолок зоны. Люстры и точки света, висевшие под прежним потолком, переезжают на новый. */
export function setCeiling(project, room, over) {
  const parts = zoneParts(project.rooms, room);
  const before = ceilingHeight(project.settings, room);
  for (const part of parts) {
    if (over) part.over = structuredClone(over);
    else delete part.over;
  }
  rehang(project, parts, before);
}
export function rehang(project, parts, before) {
  const after = ceilingHeight(project.settings, parts[0]);
  if (after === before) return;
  const inside = (item) => parts.some((r) => contains(r, item.x, item.y));
  for (const o of project.objects) if (isHung(o) && near((o.z ?? 0) + o.h, before) && inside(o)) o.z = round(clamp(after - o.h, 0, 4));
  for (const p of project.points ?? []) if (near(p.height, before) && inside(p)) p.height = after;
}
export const isHung = (o) => HUNG.has(CATALOG_MAP.get(o.type)?.model?.[0]);

/** Источники света линий и спотов для 3D: длинная линия делится на несколько ламп. */
export function ceilingLamps(data, room) {
  const o = overOf(room);
  const { x, y, w, d } = innerBox(data, room);
  const at = ceilingHeight(data.settings, room) - 0.02;
  const lamps = [];
  const along = (points, closed, lm, k, soft) => {
    const total = lineLength({ points, closed });
    const n = Math.max(1, Math.min(4, Math.round(total / 1.6)));
    for (let i = 0; i < n; i++) lamps.push({ position: [...pointOn(points, closed, ((i + 0.5) * total) / n)], power: (lm * total) / n, kelvin: k, down: !soft, ...(soft && { soft: true }) });
  };
  for (const l of o.lines) if (!l.off && l.lm) along(l.points, l.closed, l.lm, l.k, false);
  if (o.edge === "float" && room.over && o.lm) along(rect(0.05, 0.05, w - 0.1, d - 0.1), true, o.lm, o.k, true);
  if (o.frame?.lit) along(rect(o.frame.w, o.frame.w, w - 2 * o.frame.w, d - 2 * o.frame.w), true, o.lm, o.k, true);
  // Соседние споты складываются в одну лампу: их десятки, а источников на комнату немного.
  const groups = Map.groupBy ? Map.groupBy(o.spots, (s) => `${Math.floor(s.x / 1.8)}:${Math.floor(s.y / 1.8)}`) : new Map(o.spots.map((s, i) => [i, [s]]));
  for (const list of groups.values()) lamps.push({ position: [sum(list, (s) => s.x) / list.length, sum(list, (s) => s.y) / list.length], power: sum(list, (s) => s.lm), kelvin: list[0].k, down: true });
  return lamps.map((l) => ({ ...l, position: [l.position[0] + x, at, l.position[1] + y] }));
}
function pointOn(points, closed, at) {
  const ring = closed ? [...points, points[0]] : points;
  let left = at;
  for (let i = 0; i < ring.length - 1; i++) {
    const [p, q] = [ring[i], ring[i + 1]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (left <= l && l > 0) return [p[0] + ((q[0] - p[0]) * left) / l, p[1] + ((q[1] - p[1]) * left) / l];
    left -= l;
  }
  return ring.at(-1);
}
