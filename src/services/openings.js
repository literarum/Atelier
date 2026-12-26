/**
 * Двери и окна. `at` — центр проёма вдоль стены, `coord` — координата самой стены.
 * hinge: start/end — петли у начала/конца отрезка; flip — открывание на другую сторону.
 */
import { DOOR_PRESETS, OPENING_DEFAULTS, WALL } from "../core/constants.js";
import { clamp, finite, round, uid } from "../core/utils.js";
import { corners, polysOverlap } from "./geometry.js";
import { onWallLine, wallAtPoint, wallsOf } from "./walls.js";

/** Полотно уже проёма минимум на зазор под коробку. */
const LEAF_GAP = 0.04;
const FRAME_ALLOWANCE = 0.11;
const MIN_WIDTH = 0.35;

export const doorLeaf = (o) => o.leafWidth ?? Math.max(MIN_WIDTH, o.width - FRAME_ALLOWANCE);
export const doorPreset = (o) =>
  DOOR_PRESETS.find((p) => Math.abs(p.opening - o.width) < 0.002 && Math.abs(p.leaf - (o.leafWidth ?? p.leaf)) < 0.002);

/** @returns {string} текст ошибки либо пустая строка */
export function checkOpening(o, walls, others = []) {
  if (o.width < MIN_WIDTH || o.width > 3 || o.sill < 0 || o.height < 0.5 || o.height + o.sill > 3.6) {
    return "Недопустимые размеры проёма";
  }
  if (o.kind === "door") {
    const badLeaf = o.leafWidth !== undefined &&
      (!finite(o.leafWidth) || o.leafWidth < MIN_WIDTH || o.leafWidth > o.width - LEAF_GAP);
    if (o.sill !== 0 || badLeaf) return "Дверное полотно должно быть уже проёма; низ двери — на уровне пола";
    if (o.hinge !== undefined && !["start", "end"].includes(o.hinge)) return "Недопустимое расположение петель";
  }
  const fits = walls.some((w) => onWallLine(o, w) && !w.balconyExterior &&
    o.at - o.width / 2 >= w.start + WALL.openingMargin && o.at + o.width / 2 <= w.end - WALL.openingMargin);
  if (!fits) return "Проём должен целиком помещаться в стене";
  const collides = others.some((p) => p.id !== o.id && onWallLine(p, o) &&
    Math.abs(p.at - o.at) < (p.width + o.width) / 2 + 0.045);
  return collides ? "Проёмы пересекаются или расположены слишком близко" : "";
}

/** Проверка с учётом высоты стен проекта. */
export function openingError(o, data) {
  return checkOpening(o, wallsOf(data.rooms), data.openings) ||
    (o.sill + o.height > data.settings.wallHeight + 0.0001 ? "Проём выше стены" : "");
}

/** Новый проём на ближайшей к точке стене. */
export function openingCandidate(kind, x, y, data, snap = (value) => value) {
  const wall = wallAtPoint(x, y, wallsOf(data.rooms).filter((w) => !w.balconyExterior));
  if (!wall || wall.dist > WALL.snapDistance) {
    return { opening: null, error: "Нажмите ближе к стене (не к ограждению балкона)" };
  }
  const defaults = OPENING_DEFAULTS[kind];
  const min = wall.start + defaults.width / 2 + WALL.openingMargin;
  const max = wall.end - defaults.width / 2 - WALL.openingMargin;
  if (min > max) return { opening: null, error: "Этот участок стены слишком короткий" };
  const opening = {
    id: null, kind, axis: wall.axis, coord: wall.coord, at: clamp(snap(wall.at), min, max),
    ...defaults, flip: false, confidence: "estimated",
  };
  const error = openingError(opening, data);
  return { opening: error ? null : opening, error };
}
export const withId = (item) => ({ ...item, id: uid() });

/** Любое изменение геометрии снимает отметку «сверено на месте». */
export function markEstimated(o) {
  o.confidence = "estimated";
  delete o.measurementDate;
}

/** Подставляет типоразмер и при необходимости сдвигает проём, чтобы он поместился в простенок. */
export function applyDoorPreset(o, preset, rooms) {
  o.width = preset.opening;
  o.leafWidth = preset.leaf;
  markEstimated(o);
  const distance = (w) => Math.abs(clamp(o.at, w.start, w.end) - o.at);
  const [nearest] = wallsOf(rooms)
    .filter((w) => onWallLine(o, w) && w.end - w.start >= o.width + 2 * WALL.openingMargin)
    .sort((a, b) => distance(a) - distance(b));
  if (nearest) {
    const inset = WALL.openingMargin + o.width / 2;
    o.at = round(clamp(o.at, nearest.start + inset, nearest.end - inset));
  }
}

/** Сектор открывания двери в виде многоугольника. */
export function doorSweep(o) {
  const steps = 16;
  const horizontal = o.axis === "h";
  const angle = horizontal ? 0 : Math.PI / 2;
  const along = o.hinge === "end" ? -1 : 1;
  const hinge = o.at + along * (-o.width / 2);
  const [hx, hy] = horizontal ? [hinge, o.coord] : [o.coord, hinge];
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const leaf = doorLeaf(o);
  const points = [[hx, hy]];
  for (let i = 0; i <= steps; i++) {
    const t = (i * Math.PI) / (2 * steps);
    const x = along * leaf * Math.cos(t);
    const y = (o.flip ? 1 : -1) * leaf * Math.sin(t);
    points.push([hx + x * c - y * s, hy + x * s + y * c]);
  }
  return points;
}
export const conflictsDoor = (o, data) =>
  data.openings.filter((p) => p.kind === "door" && polysOverlap(corners(o), doorSweep(p), 0.01));
