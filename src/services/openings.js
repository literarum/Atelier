/**
 * Двери и окна. `at` — центр проёма вдоль стены, `coord` — координата самой стены (см. lines.js).
 * hinge: start/end — петли у начала/конца отрезка; flip — открывание на другую сторону; style — вид полотна.
 */
import { DOOR_PRESETS, OPENING_DEFAULTS, OPENING_STYLES, WALL } from "../core/constants.js";
import { clamp, finite, round, uid } from "../core/utils.js";
import { fitOf } from "./fit.js";
import { corners, polysOverlap } from "./geometry.js";
import { frame, pointAt } from "./lines.js";
import { arrange, BLOCK_TEMPLATES, blockSweeps, isBlock, sectionsValid } from "./sections.js";
import { activeOpenings, allWalls, insideOf, onWallLine, placeOn, wallAtPoint, wallsOf } from "./walls.js";

/** Полотно уже проёма минимум на зазор под коробку. */
const LEAF_GAP = 0.04;
const FRAME_ALLOWANCE = 0.11;
const MIN_WIDTH = 0.35;

export const styleOf = (o) => o.style ?? (o.kind === "door" ? "swing" : "single");
/** Как проём показан на плане: распашной, двустворчатый, раздвижной или пустой. */
const FAMILY = { entry: "swing", bifold: "swing", pocket: "sliding", folding: "sliding", round: "arch", empty: "arch" };
export const doorFamily = (o) => FAMILY[styleOf(o)] ?? styleOf(o);
/** Раздвижная дверь и арка не занимают место при открывании. */
export const isSwinging = (o) => o.kind === "door" && ["swing", "double", "entry", "bifold"].includes(styleOf(o));
/** У арки и пустого проёма полотна нет. */
export const hasLeaf = (o) => o.kind === "door" && doorFamily(o) !== "arch";
export const doorLeaf = (o) => o.leafWidth ?? Math.max(MIN_WIDTH, o.width - FRAME_ALLOWANCE);
export const doorPreset = (o) =>
  DOOR_PRESETS.find((p) => Math.abs(p.opening - o.width) < 0.002 && Math.abs(p.leaf - (o.leafWidth ?? p.leaf)) < 0.002);
export const openingName = (o) => {
  const [, name] = OPENING_STYLES[o.kind].find(([key]) => key === styleOf(o));
  return name;
};

/** Открыта ли дверь, пока её не трогали: межкомнатные стоят открытыми, входная и балконная закрыты. @param beside помещения по сторонам стены */
export const standsOpen = (o, beside) => o.open ?? (o.kind === "door" && Boolean(beside.a && beside.b && beside.a.kind !== "balcony" && beside.b.kind !== "balcony"));

/** @returns {string} текст ошибки либо пустая строка */
export function checkOpening(o, walls, others = []) {
  if (o.width < MIN_WIDTH || o.width > 6 || o.sill < 0 || o.height < 0.5 || o.height + o.sill > 3.6) {
    return "Недопустимые размеры проёма";
  }
  if (o.kind === "door") {
    const badLeaf = o.leafWidth !== undefined &&
      (!finite(o.leafWidth) || o.leafWidth < MIN_WIDTH || o.leafWidth > o.width - LEAF_GAP);
    if (o.sill !== 0 || badLeaf) return "Дверное полотно должно быть уже проёма; низ двери — на уровне пола";
    if (o.hinge !== undefined && !["start", "end"].includes(o.hinge)) return "Недопустимое расположение петель";
  }
  if (isBlock(o) !== Boolean(o.sections) || (o.sections && !sectionsValid(o.sections))) return "Некорректные секции блока";
  const fits = walls.some((w) => onWallLine(o, w) && !w.balconyExterior &&
    placeOn(w, o) - o.width / 2 >= w.start + WALL.openingMargin && placeOn(w, o) + o.width / 2 <= w.end - WALL.openingMargin);
  if (!fits) return "Проём должен целиком помещаться в стене";
  const collides = others.some((p) => p.id !== o.id && onWallLine(p, o) && !(o.status && p.status && o.status !== p.status) &&
    Math.abs(p.at - o.at) < (p.width + o.width) / 2 + 0.045);
  return collides ? "Проёмы пересекаются или расположены слишком близко" : "";
}

/** Проверка с учётом высоты стен проекта. */
export function openingError(o, data) {
  return checkOpening(o, allWalls(data), data.openings) ||
    (o.sill + o.height > data.settings.wallHeight + 0.0001 ? "Проём выше стены" : "");
}

/** Новый проём на ближайшей к точке стене. */
export function openingCandidate(kind, x, y, data, snap = (value) => value, style = undefined) {
  const wall = wallAtPoint(x, y, allWalls(data).filter((w) => !w.balconyExterior && w.status !== "demolish"));
  if (!wall || wall.dist > WALL.snapDistance) {
    return { opening: null, error: "Нажмите ближе к стене (не к ограждению балкона)" };
  }
  const defaults = { ...OPENING_DEFAULTS[kind], ...OPENING_DEFAULTS[style] };
  const min = wall.start + defaults.width / 2 + WALL.openingMargin;
  const max = wall.end - defaults.width / 2 - WALL.openingMargin;
  if (min > max) return { opening: null, error: "Этот участок стены слишком короткий" };
  const opening = {
    id: null, kind, axis: wall.axis, coord: wall.coord, ...(wall.axis === "s" && { angle: wall.angle }),
    at: clamp(snap(wall.at), min, max), ...defaults, ...(style && { style }), flip: false, confidence: "estimated",
  };
  if (!hasLeaf(opening)) delete opening.leafWidth;
  if (isBlock(opening)) opening.sections = arrange(BLOCK_TEMPLATES[0][2](), opening.width);
  const error = openingError(opening, data);
  return { opening: error ? null : opening, error };
}
/** Дверь это или окно — по виду проёма. */
export const kindOfStyle = (style) => (OPENING_STYLES.window.some(([key]) => key === style) ? "window" : "door");
export const withId = (item) => ({ ...item, id: uid() });

/** Любое изменение геометрии снимает отметку «сверено на месте». */
export function markEstimated(o) {
  o.confidence = "estimated";
  delete o.measurementDate;
}

/** Подставляет типоразмер и при необходимости сдвигает проём, чтобы он поместился в простенок. */
export function applyDoorPreset(o, preset, data) {
  o.width = preset.opening;
  o.leafWidth = preset.leaf;
  markEstimated(o);
  fitIntoWall(o, Array.isArray(data) ? wallsOf(data) : allWalls(data));
}
/** Сдвигает проём внутрь ближайшего участка, где он помещается. */
export function fitIntoWall(o, walls) {
  const distance = (w) => Math.abs(clamp(o.at, w.start, w.end) - o.at);
  const [nearest] = walls
    .filter((w) => onWallLine(o, w) && w.end - w.start >= o.width + 2 * WALL.openingMargin)
    .sort((a, b) => distance(a) - distance(b));
  if (!nearest) return;
  const inset = WALL.openingMargin + o.width / 2;
  o.at = round(clamp(o.at, nearest.start + inset, nearest.end - inset));
}

/** Сектор открывания одного полотна в виде многоугольника. */
export function doorSweep(o) {
  return sector(o, o.hinge === "end" ? -1 : 1, doorLeaf(o) / (styleOf(o) === "bifold" ? 2 : 1));
}
function sector(o, side, leaf) {
  const steps = 16;
  const { radians } = frame(o);
  const [hx, hy] = pointAt(o, o.at + side * (-o.width / 2));
  const c = Math.cos(radians);
  const s = Math.sin(radians);
  const points = [[hx, hy]];
  for (let i = 0; i <= steps; i++) {
    const t = (i * Math.PI) / (2 * steps);
    const x = side * leaf * Math.cos(t);
    const y = (o.flip ? 1 : -1) * leaf * Math.sin(t);
    points.push([hx + x * c - y * s, hy + x * s + y * c]);
  }
  return points;
}
/** Все секторы открывания: у двустворчатой двери их два, у раздвижной и арки нет. */
export function doorSweeps(o, data) {
  if (isBlock(o)) return blockSweeps(o, insideOf(o, data));
  if (!isSwinging(o)) return [];
  return styleOf(o) === "double" ? [1, -1].map((side) => sector(o, side, doorLeaf(o) / 2)) : [doorSweep(o)];
}
export const conflictsDoorShape = (parts, data) =>
  activeOpenings(data).filter((p) => doorSweeps(p, data).some((sweep) => parts.some((part) => polysOverlap(part, sweep, 0.01))));
export const conflictsDoor = (o, data) => conflictsDoorShape([corners(o)], data);

const USUAL_SASHES = { casement2: 2, casement3: 3, french: 2 };
/**
 * Створки окна слева направо, если смотреть из комнаты: fix, left, right, tiltleft, tiltright, tilt, top или slide.
 * Петли по умолчанию — у краёв окна, средняя створка тройного окна глухая.
 */
export function sashesOf(o) {
  const style = styleOf(o);
  const auto = USUAL_SASHES[style] ?? { panoramic: Math.max(1, Math.round(o.width / 0.9)), grid: Math.max(1, Math.round(o.width / 0.75)), slider: Math.max(2, Math.round(o.width / 0.85)) }[style] ?? 1;
  const n = o.fit?.n || Math.min(8, auto);
  return Array.from({ length: n }, (_, i) => {
    const chosen = o.fit?.[`sash${i + 1}`];
    if (chosen) return chosen;
    if (style === "slider") return "slide";
    if (style === "fixed" || (style === "panoramic" && i % 2 === 1) || (n === 3 && i === 1)) return "fix";
    return n === 1 ? "tiltright" : i < n / 2 ? "tiltleft" : "tiltright";
  });
}

/** Обычные значения для вида двери, если они отличаются от общих. */
export const DOOR_USUAL = Object.freeze({
  entry: { leafT: 0.07, threshold: "wood", lever: "plate", eye: true, hingeN: 3, casingAt: "open" },
  sliding: { lever: "bar" }, pocket: { lever: "flush" }, bifold: { leafT: 0.034 }, arch: { casing: "flat" }, round: { casing: "none" },
});
export const doorFit = (o) => fitOf("door", o.fit, DOOR_USUAL[styleOf(o)]);
/** Наличник отступает от края коробки: видна её кромка. */
const SET = 0.012;
/**
 * Геометрия коробки. c — половина просвета между стойками, top — низ притолоки, edge — внутренний край наличника,
 * sides — с каких сторон стены стоят наличники (−1 и 1 поперёк стены), flip — сторона открывания.
 */
export function doorShape(o) {
  const fit = doorFit(o);
  const flip = o.flip ? 1 : -1;
  const c = hasLeaf(o) && o.leafWidth ? clamp(o.leafWidth / 2 + fit.gap, 0.15, o.width / 2 - 0.012) : o.width / 2 - (styleOf(o) === "round" ? 0 : fit.frame);
  const hidden = fit.casing === "none" || (fit.edge === "flush" && isSwinging(o)) || styleOf(o) === "empty";
  const sides = hidden ? [] : { both: [-1, 1], open: [flip], back: [-flip] }[fit.casingAt];
  return { fit, flip, c, top: o.height - (styleOf(o) === "round" ? 0 : fit.frame), edge: c + SET + (fit.edge === "rebate" ? 0.01 : 0), sides };
}
/** Насколько наличник выходит за проём на стороне side: до него доходит плинтус. */
export function casingReach(o, side) {
  if (o.kind !== "door") return 0;
  const { sides, edge, fit } = doorShape(o);
  return sides.includes(side) ? Math.max(0, edge + fit.casingW - o.width / 2) : 0;
}
