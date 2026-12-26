/** Стены не хранятся в проекте: они выводятся из границ помещений. */
import { WALL } from "../core/constants.js";
import { clamp, round, sum } from "../core/utils.js";
import { obbOverlap, unionRectArea } from "./geometry.js";
import { roomArea } from "./zones.js";

/** Массив помещений неизменяем между правками, поэтому результат можно кэшировать по ссылке. */
const cache = new WeakMap();
export function wallsOf(rooms) {
  if (!cache.has(rooms)) cache.set(rooms, generateWalls(rooms));
  return cache.get(rooms);
}

/**
 * Делит границы помещений на отрезки так, чтобы соседние комнаты делили одну стену,
 * а швы внутри составной зоны исчезали.
 */
export function generateWalls(rooms) {
  const groups = new Map();
  const add = (axis, coord, a, b, side, room) => {
    const key = `${axis}:${round(coord, 4)}`;
    if (!groups.has(key)) groups.set(key, { axis, coord, intervals: [] });
    groups.get(key).intervals.push({
      a: round(a, 4), b: round(b, 4), side, zone: room.zone || room.id, balcony: room.kind === "balcony",
    });
  };
  for (const r of rooms) {
    add("h", r.y, r.x, r.x + r.w, "top", r);
    add("h", r.y + r.d, r.x, r.x + r.w, "bottom", r);
    add("v", r.x, r.y, r.y + r.d, "left", r);
    add("v", r.x + r.w, r.y, r.y + r.d, "right", r);
  }
  return [...groups.values()].flatMap(splitGroup);
}

function splitGroup({ axis, coord, intervals }) {
  const stops = [...new Set(intervals.flatMap((v) => [v.a, v.b]))].sort((a, b) => a - b);
  const segments = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const [start, end] = [stops[i], stops[i + 1]];
    if (end - start < WALL.epsilon) continue;
    const middle = (start + end) / 2;
    const covering = intervals.filter((v) => middle >= v.a - 1e-4 && middle <= v.b + 1e-4);
    if (!covering.length) continue;
    const isInnerSeam = covering.length >= 2 && covering.every((v) => v.zone === covering[0].zone);
    if (isInnerSeam) continue;
    const exterior = covering.length === 1;
    segments.push({
      axis, coord, start, end, exterior,
      balconyExterior: exterior && covering[0].balcony,
      id: `${axis}_${round(coord, 3)}_${round(start, 3)}_${round(end, 3)}`,
    });
  }
  return segments;
}

export const wallThickness = (wall, settings) =>
  wall.balconyExterior ? WALL.balconyThickness : settings.wallThickness * (wall.exterior ? WALL.exteriorFactor : 1);

/** Проём лежит на той же линии, что и стена. */
export const onWallLine = (opening, wall) =>
  opening.axis === wall.axis && Math.abs(opening.coord - wall.coord) < WALL.epsilon;

export function wallAtPoint(x, y, walls) {
  let best = null;
  for (const wall of walls) {
    const [along, across] = wall.axis === "h" ? [x, y] : [y, x];
    const at = clamp(along, wall.start, wall.end);
    const dist = Math.hypot(Math.abs(across - wall.coord), along - at);
    if (!best || dist < best.dist) best = { ...wall, at, dist };
  }
  return best;
}

/** Отрезки стены [начало, конец], оставшиеся после вырезания проёмов. */
export function solidSpans(wall, openings, epsilon = 0) {
  const cuts = openings
    .filter((o) => onWallLine(o, wall) && o.at + o.width / 2 > wall.start && o.at - o.width / 2 < wall.end)
    .sort((a, b) => a.at - b.at);
  const spans = [];
  let left = wall.start;
  for (const o of cuts) {
    const from = Math.max(wall.start, o.at - o.width / 2);
    const to = Math.min(wall.end, o.at + o.width / 2);
    if (from > left + epsilon) spans.push([left, from]);
    left = Math.max(left, to);
  }
  if (left < wall.end - epsilon) spans.push([left, wall.end]);
  return spans;
}

/** Сплошные блоки стены в формате предмета. Проёмы от пола вырезаются, если предмет ниже их верха. */
export function wallBlocks(wall, data, height = 0) {
  const thickness = wallThickness(wall, data.settings);
  const passages = data.openings.filter((o) => o.sill <= 0 && o.height >= height);
  return solidSpans(wall, passages).map(([a, b]) =>
    wall.axis === "h"
      ? { x: (a + b) / 2, y: wall.coord, w: b - a, d: thickness, rotation: 0 }
      : { x: wall.coord, y: (a + b) / 2, w: thickness, d: b - a, rotation: 0 });
}

export const wallCollision = (o, wall, data) =>
  wallBlocks(wall, data, o.h).some((block) => obbOverlap(o, block, 0.005));

/** Площадь пола за вычетом толщины стен; дверные проёмы считаются полом. */
export function clearFloor(data) {
  const blocks = wallsOf(data.rooms).flatMap((wall) => wallBlocks(wall, data));
  return sum(data.rooms.filter((r) => r.kind !== "balcony"), (r) => {
    const covered = blocks
      .map((b) => {
        const x = Math.max(r.x, b.x - b.w / 2);
        const y = Math.max(r.y, b.y - b.d / 2);
        return { x, y, w: Math.min(r.x + r.w, b.x + b.w / 2) - x, d: Math.min(r.y + r.d, b.y + b.d / 2) - y };
      })
      .filter((b) => b.w > 0 && b.d > 0);
    return roomArea(r) - unionRectArea(covered);
  });
}

/**
 * Наружные L-образные углы. Отрезки стен заканчиваются на осевых линиях, поэтому без заполнения
 * на внешнем углу остаётся квадратная выемка размером с половину толщины стены.
 */
export function wallCorners(walls, settings) {
  const ends = new Map();
  for (const wall of walls) {
    for (const [at, side] of [[wall.start, "after"], [wall.end, "before"]]) {
      const [x, y] = wall.axis === "h" ? [at, wall.coord] : [wall.coord, at];
      const key = `${round(x)}:${round(y)}`;
      if (!ends.has(key)) ends.set(key, { x, y, h: {}, v: {} });
      ends.get(key)[wall.axis][side] = wall;
    }
  }
  return [...ends.values()].flatMap(({ x, y, h, v }) => {
    const horizontal = Object.values(h);
    const vertical = Object.values(v);
    if (horizontal.length !== 1 || vertical.length !== 1) return [];
    return [{
      x, y,
      w: wallThickness(vertical[0], settings),
      d: wallThickness(horizontal[0], settings),
      walls: [horizontal[0], vertical[0]],
    }];
  });
}
