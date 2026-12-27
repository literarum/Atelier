/**
 * Импорт обмера телефоном: скан RoomPlan (JSON, лидар iPhone и iPad) и чертёж DXF из программ-сканеров.
 * Оба сводятся к отрезкам стен; из них находятся замкнутые помещения, а стены соседних комнат сводятся в общие оси.
 */
import { finite, median, round, sum } from "../core/utils.js";
import { LIMITS, OPENING_DEFAULTS, WALL } from "../core/constants.js";
import { createPolygonRoom, createWall, newObject } from "./editing.js";
import { openingError, withId } from "./openings.js";
import { boxOf, edgesOf, isSimple, perimeter, pointInside, signedArea } from "./polygon.js";
import { parseDxf } from "./scan-dxf.js";
import { facesOf } from "./scan-faces.js";
import { contourChoices, uncovered } from "./scan-floor.js";
import { projectValid } from "./validation.js";
import { allWalls, wallAtPoint } from "./walls.js";

const THIN = 0.14;
const EDGE = WALL.openingMargin;
/** Предметы RoomPlan и ближайшие к ним из каталога. */
const ITEMS = {
  storage: "wardrobe", refrigerator: "fridge", stove: "stove", oven: "oven", bed: "bed", sink: "sink", washerDryer: "washer", toilet: "toilet", bathtub: "bathtub", dishwasher: "dishwasher",
  table: "table", sofa: "sofa", chair: "chair", television: "tv", fireplace: "fireplace", stairs: "stairs",
};

/** RoomPlan называет «хранением» всё от навесного шкафа до гардероба: вид выбирается по высоте и месту. */
function storageType({ w, h, z }, kitchen) {
  if (z > 0.9) return "wallcabinet";
  if (h > 1.4) return "wardrobe";
  if (kitchen && h > 0.7) return "base_doors";
  return h < 0.7 && w < 0.7 ? "nightstand" : "dresser";
}

/** @returns {object | null} разобранный скан или null, если это не скан */
export function parseScan(text, name = "") {
  const head = text.trimStart();
  if (/\.dxf$/i.test(name) || /^(0|999)\s*[\r\n]/.test(head)) return parseDxf(text);
  if (!head.startsWith("{") && !head.startsWith("[")) return null;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  return fromRoomPlan(data);
}

/** Категория в JSON Swift записана ключом объекта: {"door": {"isOpen": true}}, а в пересказах — строкой. */
const kindOf = (c) => (typeof c === "string" ? c : c && typeof c === "object" ? Object.keys(c)[0] : "") ?? "";
const flatten = (m) => (Array.isArray(m) ? m.flat() : m && typeof m === "object" ? Object.values(m).flat() : []);

function placed(list) {
  if (!Array.isArray(list)) return [];
  return list.flatMap((s) => {
    const m = flatten(s?.transform).map(Number);
    const size = flatten(s?.dimensions).map(Number);
    if (m.length !== 16 || size.length < 2 || ![...m, ...size].every(finite)) return [];
    const length = Math.hypot(m[0], m[2]) || 1;
    const along = [m[0] / length, m[2] / length];
    return [{ kind: kindOf(s.category), x: m[12], y: m[14], up: m[13], along, w: size[0], h: size[1], d: size[2] ?? 0, corners: s.polygonCorners, matrix: m }];
  });
}
function fromRoomPlan(data) {
  const rooms = Array.isArray(data?.rooms) && data.rooms.some((r) => Array.isArray(r?.walls)) ? data.rooms : [data];
  const all = (key) => {
    const own = placed(data?.[key]);
    return own.length || rooms[0] === data ? own : rooms.flatMap((r) => placed(r[key]));
  };
  const walls = all("walls");
  if (!walls.length) return null;
  const floor = Math.min(...walls.map((w) => w.up - w.h / 2));
  const opening = (kind) => (o) => ({ kind, x: o.x, y: o.y, width: o.w, height: o.h, sill: Math.max(0, o.up - o.h / 2 - floor), arch: o.kind === "opening" });
  /** Пол — многоугольник в своей плоскости; у старых версий есть только размеры. */
  const outlineOf = ({ corners, matrix: m, w, h }) => {
    const local = Array.isArray(corners) && corners.length > 2 ? corners.map((c) => flatten(c).map(Number)) : [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    return local.map(([x, y, z = 0]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[2] * x + m[6] * y + m[10] * z + m[14]]);
  };
  return {
    source: "RoomPlan",
    floors: all("floors").map(outlineOf).filter((points) => points.flat().every(finite) && Math.abs(signedArea(points)) > 0.7),
    height: median(walls.map((w) => w.h)),
    segments: walls.map(({ x, y, along: [ax, ay], w }) => [[x - (ax * w) / 2, y - (ay * w) / 2], [x + (ax * w) / 2, y + (ay * w) / 2]]),
    openings: [...all("doors").map(opening("door")), ...all("openings").map((o) => ({ ...opening("door")(o), arch: true })), ...all("windows").map(opening("window"))],
    objects: all("objects").filter((o) => ITEMS[o.kind]).map((o) => ({
      type: ITEMS[o.kind], x: o.x, y: o.y, w: o.w, d: o.d, h: o.h, z: Math.max(0, o.up - o.h / 2 - floor), rotation: (Math.atan2(o.along[1], o.along[0]) * 180) / Math.PI,
    })),
  };
}

/** Преобладающее направление стен, градусы от 0 до 90. */
export function mainAngle(segments) {
  // Угол умножается на четыре: тогда стены под 0°, 90° и 180° складываются, а не гасят друг друга.
  const [x, y] = segments.reduce(([sx, sy], [a, b]) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const angle = Math.atan2(dy, dx) * 4;
    const l = Math.hypot(dx, dy);
    return [sx + Math.cos(angle) * l, sy + Math.sin(angle) * l];
  }, [0, 0]);
  return Math.atan2(y, x) / 4;
}

/** Контуры «в чистоте» превращаются в контуры по осям стен: у соседей появляется общая стена. */
export function toAxes(contours, usual = THIN) {
  const gaps = [];
  const lists = contours.map((points) => (signedArea(points) < 0 ? points.toReversed() : points));
  const sides = lists.map((points) => edgesOf(points).map(([a, b]) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const along = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    return { a, b, length, along, out: [along[1], -along[0]] };
  }));
  const shifted = sides.map((list, i) => list.map((s) => {
    const found = [];
    sides.forEach((others, j) => {
      if (i === j) return;
      for (const o of others) {
        if (s.along[0] * o.along[0] + s.along[1] * o.along[1] > -0.995) continue;
        const gap = (o.a[0] - s.a[0]) * s.out[0] + (o.a[1] - s.a[1]) * s.out[1];
        if (gap < -0.03 || gap > 0.5) continue;
        const [p, q] = [o.b, o.a].map((v) => (v[0] - s.a[0]) * s.along[0] + (v[1] - s.a[1]) * s.along[1]);
        const overlap = Math.min(q, s.length) - Math.max(p, 0);
        if (overlap > 0.2) found.push({ gap: Math.max(0, gap), overlap });
      }
    });
    const total = sum(found, (f) => f.overlap);
    if (found.length) gaps.push(...found.filter((f) => f.gap > 0.05).map((f) => f.gap));
    return found.length ? sum(found, (f) => f.gap * f.overlap) / total / 2 : usual / 2;
  }));
  const moved = lists.map((points, i) => points.map((p, k) => {
    const n = points.length;
    const [before, after] = [(k + n - 1) % n, k];
    const [u, v] = [sides[i][before], sides[i][after]];
    const [du, dv] = [shifted[i][before], shifted[i][after]];
    const cross = u.out[0] * v.out[1] - u.out[1] * v.out[0];
    if (Math.abs(cross) < 0.05) return [p[0] + v.out[0] * dv, p[1] + v.out[1] * dv];
    // Точка пересечения двух сдвинутых сторон.
    const [cu, cv] = [u.out[0] * p[0] + u.out[1] * p[1] + du, v.out[0] * p[0] + v.out[1] * p[1] + dv];
    return [(cu * v.out[1] - cv * u.out[1]) / cross, (u.out[0] * cv - v.out[0] * cu) / cross];
  }));
  return { contours: settle(moved), thickness: gaps.length ? median(gaps) : usual };
}
/** Почти совпавшие координаты вершин сводятся в одну: иначе между комнатами остались бы щели и нахлёсты. */
function settle(contours, near = 0.09) {
  const snap = (axis) => {
    const values = contours.flatMap((points) => points.map((p) => p[axis])).sort((a, b) => a - b);
    const groups = [];
    for (const v of values) {
      const last = groups.at(-1);
      if (last && v - last[0] <= near) last.push(v);
      else groups.push([v]);
    }
    const table = groups.map((g) => [g[0], g.at(-1), round(sum(g, (v) => v) / g.length, 3)]);
    return (v) => table.find(([low, high]) => v >= low && v <= high)[2];
  };
  const [x, y] = [snap(0), snap(1)];
  return contours.map((points) => tidy(points.map((p) => [x(p[0]), y(p[1])]))).filter((points) => points.length >= 3 && isSimple(points));
}
/** Убирает лишние вершины на прямой и слишком короткие стороны. */
export function tidy(points) {
  let list = points.filter((p, i) => Math.hypot(p[0] - points.at(i - 1)[0], p[1] - points.at(i - 1)[1]) > 0.015);
  const straight = (i) => {
    const [a, b, c] = [list.at(i - 1), list[i], list[(i + 1) % list.length]];
    return Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 0.012 * Math.hypot(c[0] - a[0], c[1] - a[1]);
  };
  for (let i = 0; i < list.length && list.length > 3;) if (straight(i)) (list = list.toSpliced(i, 1)), (i = 0);
  else i++;
  return list;
}

/** Название по площади и сантехнике: пользователь потом поправит. */
function nameOf(points, objects, n) {
  const inside = new Set(objects.filter((o) => pointInside(points, o.x, o.y)).map((o) => o.type));
  const has = (...types) => types.some((t) => inside.has(t));
  const kitchen = has("stove", "oven", "fridge", "dishwasher");
  if (has("bed") && (kitchen || has("toilet", "bathtub"))) return "Студия";
  if (has("toilet", "bathtub")) return "Санузел";
  if (kitchen) return has("sofa") ? "Кухня-гостиная" : "Кухня";
  if (has("bed")) return "Спальня";
  if (has("sofa", "tv")) return "Гостиная";
  return `Помещение ${n}`;
}

const usable = (faces) => faces.map(tidy).filter((p) => p.length >= 3 && Math.abs(signedArea(p)) > 0.7 && (2 * Math.abs(signedArea(p))) / perimeter(p) > 0.3 && isSimple(p));

/**
 * @param base пустой проект @param scan что разобрал parseScan
 * @returns {{project, report: {rooms, openings, objects, walls, openSides, lostOpenings, area, source}}}
 */
export function projectFromScan(base, scan, name = "Скан квартиры") {
  const angle = mainAngle(scan.segments);
  const [c, s] = [Math.cos(-angle), Math.sin(-angle)];
  const turn = ([x, y]) => [x * c - y * s, x * s + y * c];
  const segments = scan.segments.map((line) => line.map(turn));
  const choices = contourChoices(segments, (scan.floors ?? []).map((f) => f.map(turn)), usable, { bridge: scan.source === "DXF" }).filter((v) => v.contours.length);
  if (!choices.length) throw Error("В файле не нашлось замкнутых помещений: проверьте, что скан закончен и стены сходятся в углах");
  let failure;
  for (const choice of choices)
    try {
      const result = assemble({ base, scan, name, angle, turn, segments }, choice);
      projectValid(result.project);
      return result;
    } catch (error) {
      failure ??= error;
    }
  throw failure;
}

function assemble({ base, scan, name, angle, turn, segments }, { contours: clear, gaps, open }) {
  const { contours, thickness } = toAxes(clear);
  if (!contours.length) throw Error("Стены в скане пересекаются: отсканируйте помещение ещё раз");
  // Начало координат — левый верхний угол квартиры.
  const all = boxOf(contours.flat());
  const shift = ([x, y]) => [round(x - all.x, 3), round(y - all.y, 3)];
  const objects = (scan.objects ?? []).map((o) => {
    const [x, y] = shift(turn([o.x, o.y]));
    return { ...o, x, y, rotation: ((Math.round(o.rotation - (angle * 180) / Math.PI) % 360) + 360) % 360 };
  });
  const project = structuredClone(base);
  Object.assign(project.meta, { title: name, scaleStatus: "surveyed" });
  if (scan.height > 1.8 && scan.height < 6) project.settings.wallHeight = round(Math.min(4, Math.max(2, scan.height)), 3);
  project.settings.wallThickness = round(Math.min(0.4, Math.max(0.08, thickness)), 3);
  project.rooms = contours.map((points, i) => createPolygonRoom(points.map(shift), nameOf(points.map(shift), objects, i + 1)));
  if (scan.source === "RoomPlan") project.walls = partitions(segments.map((line) => line.map(shift)), project.rooms);

  const wanted = [...(scan.openings ?? []).map((o) => ({ ...o, at: shift(turn([o.x, o.y])) })), ...(scan.openings ? [] : gaps.map((g) => ({ kind: "door", width: g.width, at: shift(g.at) })))];
  let lostOpenings = 0;
  for (const o of wanted) {
    const fit = openingFrom(o, project);
    // Проём, снятый с двух сторон стены, — один и тот же.
    if (fit && project.openings.some((p) => p.axis === fit.axis && Math.abs(p.coord - fit.coord) < 0.05 && Math.abs(p.at - fit.at) < (p.width + fit.width) / 2)) continue;
    if (fit && !openingError(fit, project)) project.openings.push(withId(fit));
    else lostOpenings++;
  }
  project.objects = objects.flatMap((o) => {
    const room = project.rooms.find((r) => pointInside(contourOf(r), o.x, o.y));
    if (!room) return [];
    const item = newObject(o.type === "wardrobe" ? storageType(o, /^(Кухня|Студия)/.test(room.name)) : o.type, o.x, o.y);
    const side = (v, usual) => (finite(v) && v > 0.05 ? round(Math.min(LIMITS.maxObjectSide, v), 3) : usual);
    return [{ ...item, w: side(o.w, item.w), d: side(o.d, item.d), h: side(o.h, item.h), rotation: o.rotation, z: o.z > 0.05 ? round(Math.min(4, o.z), 3) : 0 }];
  });
  const area = sum(clear, (p) => Math.abs(signedArea(p)));
  const report = { rooms: project.rooms.length, openings: project.openings.length, objects: project.objects.length, walls: project.walls?.length ?? 0, openSides: open, lostOpenings, area, source: scan.source };
  return { project, report };
}
/** Стены, не ставшие границей помещения, остаются отдельными перегородками. */
function partitions(segments, rooms) {
  const known = rooms.flatMap((r) => edgesOf(contourOf(r)));
  const found = [];
  for (const line of segments)
    for (const part of uncovered(line, [...known, ...found], 0.25)) {
      const [[ax, ay], [bx, by]] = part;
      const inside = rooms.some((r) => pointInside(contourOf(r), (ax + bx) / 2, (ay + by) / 2));
      if (inside && Math.hypot(bx - ax, by - ay) > 0.4) found.push(part);
    }
  // Почти прямая перегородка ставится ровно.
  const level = ([a, b], axis) => (Math.abs(a[axis] - b[axis]) < Math.abs(a[1 - axis] - b[1 - axis]) * 0.07 ? [a, b].map((p) => p.with(axis, round((a[axis] + b[axis]) / 2, 3))) : [a, b]);
  return found.map((part) => createWall(...level(level(part, 0), 1)));
}
/** Контур, снятый камерой, становится помещением справа от готового плана: углы выправляются, стены идут по осям. */
export function roomFromContour(points, project) {
  const segments = edgesOf(points);
  const angle = mainAngle(segments);
  const [c, s] = [Math.cos(-angle), Math.sin(-angle)];
  const [face] = facesOf(segments.map((line) => line.map(([x, y]) => [x * c - y * s, x * s + y * c]))).faces;
  if (!face) throw Error("Контур не замкнулся: обойдите углы ещё раз");
  const [axes] = toAxes([tidy(face)], project.settings.wallThickness).contours;
  if (!axes) throw Error("Контур пересекает сам себя: обойдите углы ещё раз");
  const box = boxOf(axes);
  const right = project.rooms.length ? Math.max(...project.rooms.map((r) => r.x + r.w)) + 1 : 0;
  return createPolygonRoom(axes.map(([x, y]) => [round(x - box.x + right, 3), round(y - box.y, 3)]), "Обмеренное помещение");
}
const contourOf = (r) => r.points ?? [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.d], [r.x, r.y + r.d]];

/** Проём из скана на ближайшей стене; высота не выше стены. @returns {object | null} */
function openingFrom(o, project) {
  const wall = wallAtPoint(...o.at, allWalls(project));
  if (!wall || wall.dist > 0.4) return null;
  const style = o.arch ? "arch" : o.kind === "door" && o.width > 1.3 ? "double" : undefined;
  const { leafWidth: _usual, ...usual } = { ...OPENING_DEFAULTS[o.kind], ...OPENING_DEFAULTS[style] };
  const height = project.settings.wallHeight;
  const sill = o.kind === "window" ? round(Math.min(o.sill ?? usual.sill, height - 0.4), 3) : 0;
  const width = round(Math.min(6, Math.max(0.4, o.width), wall.end - wall.start - EDGE * 2 - 0.002), 3);
  const at = Math.min(wall.end - width / 2 - EDGE - 0.001, Math.max(wall.start + width / 2 + EDGE + 0.001, wall.at));
  return {
    id: null, kind: o.kind, axis: wall.axis, coord: wall.coord, ...(wall.axis === "s" && { angle: wall.angle }), at: round(at, 3), ...usual, ...(style && { style }), flip: false,
      confidence: width < o.width - 0.01 ? "estimated" : "measured",
    sill, width, height: round(Math.min(height - sill, 3.6 - sill, Math.max(0.3, o.height ?? usual.height)), 3),
  };
}
