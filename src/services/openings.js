/**
 * Двери и окна. `at` — центр проёма вдоль стены, `coord` — координата самой стены (см. lines.js).
 * hinge: start/end — петли у начала/конца отрезка; flip — открывание на другую сторону; style — вид полотна.
 */
import { DOOR_PRESETS, OPENING_DEFAULTS, OPENING_STYLES, WALL } from "../core/constants.js";
import { clamp, finite, round, uid } from "../core/utils.js";
import { fitOf } from "./fit.js";
import { corners, polysOverlap } from "./geometry.js";
import { frame, pointAt } from "./lines.js";
import { arrange, BLOCK_TEMPLATES, blockName, blockSweeps, isBlock, MAX_SECTIONS, sectionsValid, seenFrom } from "./sections.js";
import { activeOpenings, allWalls, insideOf, onWall, onWallLine, placeOn, wallAtPoint, wallsOf } from "./walls.js";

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
  if (isBlock(o) && o.sections) return blockName(o);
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

/** Дверь это или окно — по виду проёма. Вид блока пишется вместе со схемой: «block:right». */
export const kindOfStyle = (style) => (OPENING_STYLES.window.some(([key]) => key === style.split(":")[0]) ? "window" : "door");
/** Размеры и секции, с которых начинается проём этого вида. */
export function usualOpening(kind, style) {
  const [base, key] = (style ?? "").split(":");
  const usual = { ...OPENING_DEFAULTS[kind], ...OPENING_DEFAULTS[base], ...(base && { style: base }) };
  if (base !== "block") return usual;
  const sections = (BLOCK_TEMPLATES.find(([k]) => k === key) ?? BLOCK_TEMPLATES[0])[2]();
  return { ...usual, width: round(sections.reduce((sum, s) => sum + s.w, 0), 3), sections };
}
/** Завершает новый проём: убирает лишнее полотно, раскладывает секции так, чтобы «справа» было справа из комнаты. */
function settle(opening, data, wall) {
  if (!hasLeaf(opening)) delete opening.leafWidth;
  else if (opening.leafWidth > opening.width - LEAF_GAP) opening.leafWidth = round(Math.max(MIN_WIDTH, opening.width - FRAME_ALLOWANCE));
  opening.height = round(Math.min(opening.height, data.settings.wallHeight - opening.sill));
  if (isBlock(opening)) opening.sections = arrange(seenFrom(opening.sections, insideOf(opening, data, wall)), opening.width);
  const error = openingError(opening, data);
  return { opening: error ? null : opening, error };
}
const onLine = (wall) => ({ axis: wall.axis, coord: wall.coord, ...(wall.axis === "s" && { angle: wall.angle }) });

/** Новый проём на ближайшей к точке стене. */
export function openingCandidate(kind, x, y, data, snap = (value) => value, style = undefined) {
  const wall = wallAtPoint(x, y, allWalls(data).filter((w) => !w.balconyExterior && w.status !== "demolish"));
  if (!wall || wall.dist > WALL.snapDistance) {
    return { opening: null, error: "Нажмите ближе к стене (не к ограждению балкона)" };
  }
  const usual = usualOpening(kind, style);
  const min = wall.start + usual.width / 2 + WALL.openingMargin;
  const max = wall.end - usual.width / 2 - WALL.openingMargin;
  if (min > max) return { opening: null, error: "Этот участок стены слишком короткий" };
  return settle({ id: null, kind, ...onLine(wall), at: clamp(snap(wall.at), min, max), ...usual, flip: false, confidence: "estimated" }, data, wall);
}

/** Просвет между соседними проёмами: чуть больше наименьшего, который пропускает проверка. */
const BETWEEN = 0.05;
/** Насколько проём можно сжать, чтобы он поместился: доля обычной ширины и самый узкий размер. */
const SQUEEZE = [0.62, 0.55];
const SLACK = 0.0005;
/** Свободные участки стены: [от, до] по её оси. skip — проём, который сейчас меняют. */
export function freeSpans(wall, data, skip = null) {
  const taken = data.openings.filter((o) => o.id !== skip && onWall(o, wall)).map((o) => [placeOn(wall, o) - o.width / 2 - BETWEEN, placeOn(wall, o) + o.width / 2 + BETWEEN]).sort((a, b) => a[0] - b[0]);
  const spans = [];
  let from = wall.start + WALL.openingMargin;
  for (const [a, b] of [...taken, [wall.end - WALL.openingMargin, Infinity]]) {
    if (a > from) spans.push([from, a]);
    from = Math.max(from, b);
  }
  return spans;
}
/** Ширина и место проёма в свободном участке, ближайшем к at; null — не помещается даже суженным. */
function placeIn(spans, width, at) {
  const least = Math.min(width, Math.max(SQUEEZE[1], width * SQUEEZE[0]));
  // Полмиллиметра запаса: округлённое место не должно выйти за край участка.
  const wide = spans.filter(([a, b]) => b - a >= width + SLACK);
  const [best] = (wide.length ? wide : spans.filter(([a, b]) => b - a >= least).sort((p, q) => q[1] - q[0] - p[1] + p[0]).slice(0, 1))
    .map(([a, b]) => {
      const w = Math.min(width, Math.floor((b - a - SLACK) * 1000) / 1000);
      return { width: w, at: round(clamp(at, a + w / 2 + SLACK / 4, b - w / 2 - SLACK / 4), 4) };
    }).sort((p, q) => Math.abs(p.at - at) - Math.abs(q.at - at));
  return best ?? null;
}
/** Новый проём в свободном месте выбранной стены, ближе к её середине. */
export function openingOnWall(wall, style, data) {
  const kind = kindOfStyle(style);
  const usual = usualOpening(kind, style);
  const place = placeIn(freeSpans(wall, data), usual.width, (wall.start + wall.end) / 2);
  if (!place) return { opening: null, error: data.openings.some((o) => onWall(o, wall)) ? "Рядом с другими проёмами нет места. Выберите проём в списке и смените его вид" : "Стена слишком короткая для этого проёма" };
  return settle({ id: null, kind, ...onLine(wall), ...usual, ...place, flip: false, confidence: "estimated" }, data, wall);
}
/** Дверь и окна одной стены — одним блоком на том же месте: ширины и низ окон сохраняются, простенки между ними отходят окнам. */
export function joinedBlock(wall, data) {
  const list = data.openings.filter((o) => onWall(o, wall) && o.status !== "demolish").sort((a, b) => placeOn(wall, a) - placeOn(wall, b));
  if (list.length < 2) return { opening: null, error: "Для блока нужны хотя бы дверь и окно на одной стене" };
  const inside = insideOf(list[0], data, wall);
  const doorAt = list.findIndex((o) => o.kind === "door");
  const sections = list.flatMap((o, i) => {
    if (o.kind === "window") return o.sections ?? seenFrom(sashesOf(o).map((open, k, { length }) => ({ w: o.width / length, open, foot: o.sill })), inside);
    // Петли у дальнего от окна края: открытая створка не закрывает окно.
    const atStart = i <= (list.length - 1) / 2;
    return [{ w: o.width, door: true, open: `tilt${atStart === inside > 0 ? "left" : "right"}`, foot: 0, low: 0.75 }];
  });
  const [from, to] = [placeOn(wall, list[0]) - list[0].width / 2, placeOn(wall, list.at(-1)) + list.at(-1).width / 2];
  const width = round(to - from, 4);
  if (width > 6 || sections.length > MAX_SECTIONS) return { opening: null, error: "Проёмы стоят слишком далеко друг от друга для одного блока" };
  const top = Math.max(...list.map((o) => o.sill + o.height));
  const source = list.find((o) => o.kind === "window");
  const { n: _count, ...fit } = Object.fromEntries(Object.entries(source?.fit ?? {}).filter(([key]) => !key.startsWith("sash")));
  const opening = { id: list[Math.max(0, doorAt)].id, kind: "window", ...onLine(wall), at: round((from + to) / 2, 4), width, height: round(top, 4), sill: 0, style: "block", sections: arrange(sections, width),
    flip: false,
    confidence: "estimated", ...(Object.keys(fit).length && { fit }), ...(source?.mats && { mats: source.mats }), ...(list.every((o) => o.status === "new") && { status: "new" }) };
  const rest = data.openings.filter((o) => !list.includes(o));
  const error = openingError(opening, { ...data, openings: rest });
  return error ? { opening: null, error } : { opening, error, rest };
}
/** Что переходит к проёму другого рода: место в стене, состояние и отметки. */
const DOOR_ONLY = ["fit", "mats", "design", "hinge", "leafWidth", "open", "sections"];
/** Меняет вид проёма, в том числе дверь на окно или балконный блок: размеры обычные для вида, но не шире свободного места. */
export function changeStyle(o, style, data, own) {
  const kind = kindOfStyle(style);
  const wall = allWalls(data).find((w) => onWall(o, w));
  const usual = { ...usualOpening(kind, style), ...own };
  for (const key of kind === o.kind ? ["sections", "leafWidth"] : DOOR_ONLY) delete o[key];
  const place = wall && placeIn(freeSpans(wall, data, o.id), usual.width, placeOn(wall, o));
  if (wall && !place) throw Error("Для этого вида не хватает места в стене");
  Object.assign(o, usual, { kind }, wall && onLine(wall), place);
  markEstimated(o);
  const { error } = settle(o, data, wall);
  if (error) throw Error(error);
}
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
