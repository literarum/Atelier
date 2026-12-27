/**
 * Режим размеров: предмет, группа, проём, стена, помещение и квартира целиком.
 * Планировка меняется кусочно-линейным отображением координат: каждой границе старого плана соответствует граница
 * нового, а между границами точки сдвигаются пропорционально. Общие стены поэтому остаются общими с точностью записи.
 */
import { LIMITS, WALL } from "../core/constants.js";
import { clamp, deep, finite, fmt, round } from "../core/utils.js";
import { groupBounds } from "./arrange.js";
import { isHung, rehang } from "./ceiling.js";
import { contains, footprint, intersects, outline } from "./geometry.js";
import { endpoints, lineFields, lineOf, pointAt, project } from "./lines.js";
import { doorLeaf, fitIntoWall, markEstimated, openingError } from "./openings.js";
import { edgesOf } from "./polygon.js";
import { setPoints } from "./reshape.js";
import { clearSize } from "./survey.js";
import { projectValid } from "./validation.js";
import { allWalls } from "./walls.js";
import { onPlan } from "./worktop.js";
import { zoneParts } from "./zones.js";

const radians = (degrees) => (degrees * Math.PI) / 180;
/** Мельче этого записанные размеры не различаются. */
const EXACT = 1e-6;

// --- предметы -------------------------------------------------------------

/** Размеры, при которых пропорции сохраняются, если задан один из них. */
export function proportional(size, key, value) {
  const factor = value / size[key];
  return Object.fromEntries(Object.entries(size).map(([k, v]) => [k, k === key ? value : round(v * factor)]));
}
const checkSide = (value, name) => {
  if (!finite(value) || value < LIMITS.thinnest || value > LIMITS.maxObjectSide) throw Error(`${name}: от ${LIMITS.thinnest * 1000} мм до ${LIMITS.maxObjectSide} м`);
};
/** Делит новую ширину между модулями: округление накапливается по краям, а не по ширинам, и сумма сходится точно. */
function shareWidth(widths, width) {
  const before = total(widths);
  let [passed, edge] = [0, 0];
  return widths.map((w) => {
    passed += w;
    const next = round((passed / before) * width);
    const own = round(next - edge);
    edge = next;
    return own;
  });
}
/**
 * Поля предмета новых размеров.
 * @param size {{w, d, h}} метры
 * @param anchor какая точка остаётся на месте: [-1…1 слева направо, -1…1 от спинки к лицу]
 */
export function resized(o, { w = o.w, d = o.d, h = o.h }, anchor = [0, 0], keepTop = isHung(o)) {
  checkSide(w, "Ширина");
  checkSide(d, "Глубина");
  checkSide(h, "Высота");
  const [x, y] = onPlan(o, [(anchor[0] * (o.w - w)) / 2, (anchor[1] * (o.d - d)) / 2]);
  const next = { x: round(x), y: round(y), w: round(w), d: round(d), h: round(h) };
  if (keepTop && next.h !== o.h) next.z = round(clamp((o.z ?? 0) + o.h - next.h, 0, 4));
  if (o.modules) next.modules = shareWidth(o.modules.map((m) => m.w), next.w).map((width, i) => ({ ...o.modules[i], w: width }));
  if (o.build) next.build = resizedBuild(o, next);
  return next;
}
/** Заданные вручную ширины и высоты отделений растут вместе со шкафом; материал и фурнитура остаются прежними. */
function resizedBuild(o, next) {
  const [fx, fy] = [next.w / o.w, next.h / o.h];
  const part = (value, factor) => (value === null || value === undefined ? value : round(clamp(value * factor, 0.05, 6)));
  return { ...o.build, columns: o.build.columns.map((c) => ({ ...c, w: part(c.w, fx), cells: c.cells.map((q) => ({ ...q, h: part(q.h, fy) })) })) };
}

/** Группа растёт вокруг точки anchor общего габарита; sizes — меняются ли сами предметы. */
export function resizeGroup(items, factor, { anchor = [0, 0], sizes = true } = {}) {
  if (!finite(factor) || factor < 0.05 || factor > 20) throw Error("Коэффициент от 5 до 2000 %");
  const area = groupBounds(items);
  const [px, py] = [area.x + (area.w * (1 + anchor[0])) / 2, area.y + (area.d * (1 + anchor[1])) / 2];
  for (const o of items) {
    if (o.locked) continue;
    const at = { x: round(px + (o.x - px) * factor), y: round(py + (o.y - py) * factor) };
    if (sizes) Object.assign(o, resized(o, { w: o.w * factor, d: o.d * factor, h: o.h * factor }), at, { z: round((o.z ?? 0) * factor) });
    else Object.assign(o, at);
    if (!o.z) delete o.z;
  }
}

// --- проёмы ---------------------------------------------------------------

export function resizeOpening(data, o, { width = o.width, height = o.height, sill = o.sill }, anchor = 0) {
  const at = round(o.at + (anchor * (o.width - width)) / 2);
  if (o.kind === "door" && o.leafWidth !== undefined) o.leafWidth = round(Math.max(0.35, Math.min(width - 0.04, doorLeaf(o) + width - o.width)));
  Object.assign(o, { at, width: round(width), height: round(height), sill: round(sill) });
  fitIntoWall(o, allWalls(data));
  markEstimated(o);
  const error = openingError(o, data);
  if (error) throw Error(error);
}

// --- планировка -----------------------------------------------------------

/** Кусочно-линейное отображение по парам «было — стало»; за крайними парами — сдвиг. */
export function mapping(pairs) {
  const sorted = [...pairs].sort((a, b) => a[0] - b[0]);
  if (sorted.some(([, to], i) => i && to - sorted[i - 1][1] < EXACT)) throw Error("Граница перешла бы за соседнюю стену. Выберите «Раздвинуть квартиру» или размер ближе к нынешнему");
  return (v) => {
    const [first, last] = [sorted[0], sorted.at(-1)];
    if (v <= first[0]) return v + first[1] - first[0];
    if (v >= last[0]) return v + last[1] - last[0];
    const i = sorted.findIndex(([from]) => from >= v);
    const [[a, a2], [b, b2]] = [sorted[i - 1], sorted[i]];
    return v === b ? b2 : a2 + ((v - a) / (b - a)) * (b2 - a2);
  };
}
/** Место отрезка внутри промежутка: доли свободного места по обе стороны сохраняются, поэтому стоявшее у края остаётся у края. */
function keepGaps([lo, hi], [a, b], [a2, b2]) {
  const [before, after] = [lo - a, b - hi];
  const rest = b2 - a2 - (hi - lo);
  // Не помещается или уже выступает — держится той стены, что ближе.
  if (Math.min(before, after, rest) <= 0) return Math.abs(before) <= Math.abs(after) ? a2 + before + (hi - lo) / 2 : b2 - after - (hi - lo) / 2;
  return a2 + (before / (before + after)) * rest + (hi - lo) / 2;
}
/** Внутренний габарит помещения по осям x и y. */
function innerSpan(room, data) {
  const pad = room.points ? { x: 0, y: 0 } : (() => {
    const clear = clearSize(room, data);
    return { x: (room.w - clear.w) / 2, y: (room.d - clear.d) / 2 };
  })();
  return { x: [room.x + pad.x, room.x + room.w - pad.x], y: [room.y + pad.y, room.y + room.d - pad.y] };
}

/**
 * Переносит проект на новую сетку границ.
 * @param fx,fy отображения координат
 * @param furniture "follow" — мебель прежних размеров держит отступы от стен, "scale" — растёт вместе с комнатой, "stay" — не двигается
 */
export function warp(data, fx, fy, furniture = "follow") {
  const next = deep(data);
  const move = ([x, y]) => [fx(x), fy(y)];
  const edges = [...data.rooms.flatMap((r) => edgesOf(outline(r))), ...(data.walls ?? []).filter((w) => w.free).map(endpoints)].map((ends) => ({ ends, line: lineOf(...ends) }));
  for (const r of next.rooms) {
    if (r.points) setPoints(r, r.points.map(move));
    else {
      const [x, y, right, bottom] = [fx(r.x), fy(r.y), fx(r.x + r.w), fy(r.y + r.d)].map((v) => round(v, 6));
      Object.assign(r, { x, y, w: round(right - x, 6), d: round(bottom - y, 6) });
    }
    if (Math.min(r.w, r.d) < LIMITS.minRoomSide) throw Error(`Помещение «${r.name}» стало бы уже ${LIMITS.minRoomSide} м`);
  }
  for (const w of next.walls ?? []) {
    const line = lineOf(...endpoints(w).map(move));
    delete w.angle;
    Object.assign(w, lineFields(line));
  }
  moveOpenings(next.openings, edges, move);
  const rooms = data.rooms.map((room, i) => ({ room, before: innerSpan(room, data), after: innerSpan(next.rooms[i], next), next: next.rooms[i] }));
  for (const { next: r, before, after } of rooms) if (r.over) scaleLights(r.over, ["x", "y"].map((k) => (after[k][1] - after[k][0]) / (before[k][1] - before[k][0])));
  for (const o of next.objects) if (furniture !== "stay") moveObject(o, rooms, move, furniture === "scale");
  for (const p of next.points ?? []) {
    const own = rooms.find(({ room }) => contains(room, p.x, p.y));
    [p.x, p.y] = (own ? ["x", "y"].map((k) => keepGaps([p[k], p[k]], own.before[k], own.after[k])) : move([p.x, p.y])).map((v) => round(v, 6));
  }
  for (const c of next.comments ?? []) [c.x, c.y] = move([c.x, c.y]).map((v) => round(v, 6));
  for (const a of next.annotations) {
    [a.x1, a.y1] = move([a.x1, a.y1]).map((v) => round(v, 6));
    [a.x2, a.y2] = move([a.x2, a.y2]).map((v) => round(v, 6));
  }
  return next;
}
/** Линии и точечный свет потолка записаны от угла комнаты и растягиваются вместе с ней. */
function scaleLights(over, [kx, ky]) {
  for (const line of over.lines ?? []) line.points = line.points.map(([x, y]) => [round(x * kx), round(y * ky)]);
  for (const spot of over.spots ?? []) Object.assign(spot, { x: round(spot.x * kx), y: round(spot.y * ky) });
}
/** Проёмы одной стены переезжают вместе: простенки между ними меняются в одной доле. */
function moveOpenings(openings, edges, move) {
  const groups = new Map();
  for (const o of openings) {
    const [own] = edges.filter(({ line }) => line.axis === o.axis && Math.abs(project(line, ...pointAt(o, o.at)).across) < 0.004 && o.at > line.start && o.at < line.end)
      .sort((a, b) => a.line.end - a.line.start - (b.line.end - b.line.start));
    if (own) groups.set(own, [...(groups.get(own) ?? []), o]);
    else {
      const [x, y] = move(pointAt(o, o.at));
      [o.at, o.coord] = [round(project(o, x, y).along, 6), round(o.axis === "h" ? y : o.axis === "v" ? x : o.coord, 6)];
    }
  }
  for (const [{ ends, line }, list] of groups) {
    const target = lineOf(...ends.map(move));
    if (target.axis === line.axis && ["coord", "start", "end"].every((k) => Math.abs(target[k] - line[k]) < EXACT)) continue;
    list.sort((a, b) => a.at - b.at);
    const gaps = list.map((o, i) => o.at - o.width / 2 - (i ? list[i - 1].at + list[i - 1].width / 2 : line.start));
    gaps.push(line.end - list.at(-1).at - list.at(-1).width / 2);
    const least = gaps.map((gap) => Math.min(gap, WALL.openingMargin));
    const [free, need] = [total(gaps) - total(least), total(least) + total(list.map((o) => o.width))];
    const spare = target.end - target.start - need;
    if (spare < -EXACT) throw Error(`На стену длиной ${fmt(target.end - target.start)} м не помещаются её двери и окна: сначала сузьте или перенесите проёмы`);
    let at = target.start;
    for (const [i, o] of list.entries()) {
      at += least[i] + (free > EXACT ? ((gaps[i] - least[i]) / free) * spare : spare / gaps.length);
      Object.assign(o, { axis: target.axis, coord: round(target.coord, 6), at: round(at + o.width / 2, 6) });
      if (target.axis === "s") o.angle = target.angle;
      else delete o.angle;
      at += o.width;
      markEstimated(o);
    }
  }
}
const total = (list) => list.reduce((a, b) => a + b, 0);
function moveObject(o, rooms, move, scale) {
  const own = rooms.find(({ room }) => contains(room, o.x, o.y));
  if (!own) {
    [o.x, o.y] = move([o.x, o.y]).map((v) => round(v));
    return;
  }
  const box = footprint(o);
  // Предмет может стоять сразу в двух частях одной зоны, например в кухне и её нише.
  const parts = zoneParts(rooms.map(({ room }) => room), own.room);
  const under = rooms.filter(({ room }) => room === own.room || (parts.includes(room) && intersects(room, box)));
  const union = (key) => Object.fromEntries(["x", "y"].map((k) => [k, [Math.min(...under.map((r) => r[key][k][0])), Math.max(...under.map((r) => r[key][k][1]))]]));
  const [before, after] = [union("before"), union("after")];
  const length = ([a, b]) => b - a;
  if (scale) {
    const [kx, ky] = [length(after.x) / length(before.x), length(after.y) / length(before.y)];
    // Повёрнутый предмет растёт вдоль собственных сторон, поэтому остаётся прямоугольным.
    const [c, s] = [Math.cos(radians(o.rotation)), Math.sin(radians(o.rotation))];
    const center = [["x", kx], ["y", ky]].map(([k, factor]) => after[k][0] + (o[k] - before[k][0]) * factor);
    Object.assign(o, resized(o, { w: o.w * Math.hypot(c * kx, s * ky), d: o.d * Math.hypot(s * kx, c * ky) }), { x: round(center[0]), y: round(center[1]) });
    return;
  }
  for (const [k, size] of [["x", box.w], ["y", box.d]]) {
    if (Math.abs(before[k][0] - after[k][0]) < EXACT && Math.abs(before[k][1] - after[k][1]) < EXACT) continue;
    o[k] = round(keepGaps([box[k], box[k] + size], before[k], after[k]));
  }
}

/** Новые края отрезка при заданной неподвижной точке: -1 — начало, 0 — середина, 1 — конец. */
const spread = (a, b, size, anchor) => {
  const still = a + ((b - a) * (1 + anchor)) / 2;
  const from = still - (size * (1 + anchor)) / 2;
  return [round(from, 6), round(from + size, 6)];
};
const breakpoints = (data, axis) => [...new Set(data.rooms.flatMap((r) => outline(r).map((p) => round(p[axis], 6))))];
/**
 * Отображение, растягивающее участок [a, b].
 * @param mode "push" — всё, что дальше, сдвигается целиком; "share" — двигается только граница, соседи меняются
 */
function stretch(data, axis, [a, b], size, anchor, mode) {
  if (Math.abs(size - (b - a)) < EXACT) return (v) => v;
  const [a2, b2] = spread(a, b, size, anchor);
  if (mode === "push") return mapping([[a, a2], [b, b2]]);
  const targets = new Map([[round(a, 6), a2], [round(b, 6), b2]]);
  return mapping(breakpoints(data, axis).concat(a, b).map((v) => round(v, 6)).filter((v, i, all) => all.indexOf(v) === i).map((v) => [v, targets.get(v) ?? v]));
}

/** @param target {{w, d}} размеры по осям стен @returns новый проект */
export function resizeRoomIn(data, id, { w, d }, { anchor = [-1, -1], mode = "push", furniture = "follow" } = {}) {
  const room = data.rooms.find((r) => r.id === id);
  for (const v of [w, d]) if (!finite(v) || v < LIMITS.minRoomSide || v > LIMITS.maxRoomSide) throw Error(`Сторона помещения от ${LIMITS.minRoomSide} до ${LIMITS.maxRoomSide} м`);
  const next = warp(data, stretch(data, 0, [room.x, room.x + room.w], w, anchor[0], mode), stretch(data, 1, [room.y, room.y + room.d], d, anchor[1], mode), furniture);
  return adjusted(next);
}
/** Стена между помещениями меняет длину вместе с ними; отдельная перегородка — сама. */
export function resizeWallIn(data, wall, length, { anchor = -1, mode = "push", furniture = "follow" } = {}) {
  if (!finite(length) || length < 0.1 || length > LIMITS.maxRoomSide) throw Error(`Длина стены от 0,1 до ${LIMITS.maxRoomSide} м`);
  if (wall.free) {
    const next = deep(data);
    const record = next.walls.find((w) => w.id === wall.id);
    const [start, end] = spread(wall.start, wall.end, length, anchor);
    Object.assign(record, { start, end });
    return adjusted(next);
  }
  if (wall.axis === "s") throw Error("Наклонная стена меняется вместе с помещением: задайте его ширину и глубину");
  const axis = wall.axis === "h" ? 0 : 1;
  const map = stretch(data, axis, [wall.start, wall.end], length, anchor, mode);
  return adjusted(axis ? warp(data, (v) => v, map, furniture) : warp(data, map, (v) => v, furniture));
}
/** @param factor {{x, y, z}} во сколько раз меняются ширина, глубина и высота @returns новый проект */
export function resizeFlat(data, { x: kx, y: ky, z: kz = 1 }, furniture = "follow") {
  for (const k of [kx, ky, kz]) if (!finite(k) || k < 0.2 || k > 5) throw Error("Квартиру можно изменить не больше чем в пять раз");
  const [x0, y0] = [Math.min(...data.rooms.map((r) => r.x)), Math.min(...data.rooms.map((r) => r.y))];
  const next = warp(data, (v) => x0 + (v - x0) * kx, (v) => y0 + (v - y0) * ky, furniture);
  if (kz !== 1) {
    const before = next.settings.wallHeight;
    next.settings.wallHeight = round(before * kz);
    for (const r of next.rooms) rehang(next, [r], before);
    for (const o of next.openings) [o.height, o.sill] = [round(o.height * kz), round(o.sill * kz)];
    if (furniture === "scale") for (const o of next.objects) if (!isHung(o)) Object.assign(o, { h: round(o.h * kz) }, o.z && { z: round(o.z * kz) });
  }
  return adjusted(next);
}
const adjusted = (next) => {
  for (const o of next.openings) if (openingError(o, next)) fitIntoWall(o, allWalls(next));
  next.meta = { ...next.meta, scaleStatus: "user-adjusted-estimate" };
  return projectValid(next);
};

/** Стороны помещения заданной площади при прежних пропорциях. */
export function sidesForArea(room, area, current) {
  const factor = Math.sqrt(area / current);
  return { w: room.w * factor, d: room.d * factor };
}
