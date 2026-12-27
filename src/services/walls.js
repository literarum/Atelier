/**
 * Стены. Границы помещений порождают стены автоматически; в проекте (data.walls) хранятся только
 * отличия — свойства отдельных участков — и самостоятельные перегородки (free: true).
 */
import { WALL } from "../core/constants.js";
import { clamp, round, sum } from "../core/utils.js";
import { contains, corners, outline } from "./geometry.js";
import { endpoints, frame, lineOf, middleOf, pointAt, project, sameLine } from "./lines.js";
import { passagesOf } from "./sections.js";
import { clipConvex, edgesOf, triangulate, unionArea } from "./polygon.js";
import { isBalcony, isOutdoor, roomArea, shellOf } from "./zones.js";

/** Поля, которые пользователь задаёт отдельной стене. */
export const WALL_PROPS = ["thickness", "material", "bearing", "status", "finishA", "finishB", "note", "infill", "glass"];

const NO_WALLS = Object.freeze([]);
/** Кэш — только для опубликованных состояний: черновик правки меняется на месте, и старый результат был бы неверен. */
const published = new WeakSet([NO_WALLS]);
export function publish(project) {
  published.add(project.rooms);
  if (project.walls) published.add(project.walls);
  return project;
}
const derivedCache = new WeakMap();
export function wallsOf(rooms) {
  if (!published.has(rooms)) return generateWalls(rooms);
  if (!derivedCache.has(rooms)) derivedCache.set(rooms, generateWalls(rooms));
  return derivedCache.get(rooms);
}

const fullCache = new WeakMap();
/** Все стены проекта: порождённые помещениями вместе со своими свойствами и отдельные перегородки. */
export function allWalls({ rooms, walls = NO_WALLS }) {
  const cached = fullCache.get(rooms);
  if (cached?.walls === walls) return cached.result;
  const own = walls.filter((w) => !w.free);
  const result = [
    ...wallsOf(rooms).map((wall) => {
      const saved = own.find((p) => coversMiddle(p, wall));
      return saved ? { ...wall, ...pick(saved), propId: saved.id } : wall;
    }),
    ...walls.filter((w) => w.free).map((w) => ({ ...w, exterior: false, balconyExterior: false })),
  ];
  if (published.has(rooms) && published.has(walls)) fullCache.set(rooms, { walls, result });
  return result;
}
const pick = (item) => Object.fromEntries(WALL_PROPS.filter((key) => item[key] !== undefined).map((key) => [key, item[key]]));
export function coversMiddle(saved, wall) {
  if (!sameLine(wall, saved)) return false;
  const at = saved.axis === "s" ? project(saved, ...pointAt(wall, middleOf(wall))).along : middleOf(wall);
  return at >= saved.start - WALL.epsilon && at <= saved.end + WALL.epsilon;
}

/** Состояние «до работ» не содержит новых стен, «после» — снесённых. */
export const existsIn = (item, phase) => item.status !== (phase === "before" ? "new" : "demolish");
export const activeWalls = (data) => allWalls(data).filter((w) => existsIn(w, data.settings.phase));
export function activeOpenings(data) {
  const walls = allWalls(data).filter((w) => w.status);
  const own = data.openings.filter((o) => existsIn(o, data.settings.phase) &&
    !walls.some((w) => !existsIn(w, data.settings.phase) && onWall(o, w)));
  const glass = data.rooms.some((r) => isBalcony(r) && !isOutdoor(r)) ? glazing(data) : [];
  return glass.length ? [...own, ...glass] : own;
}
const GLAZING = { cold: "slider", warm: "casement2", frameless: "slider", french: "panoramic" };
/** Остекление балкона как обычные окна на всю стену: glazing — id стены, к которой оно относится. */
export function glazing(data) {
  const { wallHeight } = data.settings;
  return allWalls(data).filter((w) => w.glazed && w.infill !== "solid" && w.end - w.start > 0.5).flatMap((wall) => {
    const { a, b } = roomsBeside(wall, data);
    const shell = shellOf(a ?? b);
    const width = round(wall.end - wall.start - 0.16, 3);
    const at = round(middleOf(wall), 4);
    if (data.openings.some((o) => onWall(o, wall))) return [];
    const sill = shell.glass === "french" ? 0.08 : shell.sill;
    const line = { glazing: wall.id, kind: "window", axis: wall.axis, coord: wall.coord, ...(wall.axis === "s" && { angle: wall.angle }), at, width, confidence: "estimated" };
    // Своя схема стены важнее общей настройки балкона.
    if (wall.glass) return [{ ...line, id: `glazing:${wall.id}`, style: "block", sill: 0, height: round(wallHeight - 0.07, 3), ...wall.glass, fit: { shift: 50, board: 0.02, boardW: 0, ...wall.glass.fit } }];
    return [{
      id: `glazing:${wall.id}`, glazing: wall.id, kind: "window", style: GLAZING[shell.glass], axis: wall.axis, coord: wall.coord, ...(wall.axis === "s" && { angle: wall.angle }), at, width,
      sill, height: round(wallHeight - sill - 0.07, 3), confidence: "estimated",
      fit: { n: clamp(Math.round(width / shell.module), 1, 8), shift: 50, board: 0.02, boardW: 0, ...(shell.glass === "frameless" && { profile: 0.035, depth: 0.05, panes: 1 }), ...(shell.glass === "cold" && {
        profile: 0.045, panes: 1 }) },
    }];
  });
}

/**
 * Делит границы помещений на отрезки так, чтобы соседние комнаты делили одну стену,
 * а швы внутри составной зоны исчезали.
 */
export function generateWalls(rooms) {
  const groups = new Map();
  const slanted = [];
  const add = (line, room) => {
    const interval = { a: line.start, b: line.end, zone: room.zone || room.id, balcony: isBalcony(room), shell: isBalcony(room) && !isOutdoor(room) };
    let group;
    if (line.axis === "s") {
      group = slanted.find((g) => sameLine(line, g));
      if (!group) slanted.push((group = { ...line, intervals: [] }));
      else [interval.a, interval.b] = endpoints(line).map((p) => project(group, ...p).along).sort((a, b) => a - b);
    } else {
      const key = `${line.axis}:${round(line.coord, 4)}`;
      if (!groups.has(key)) groups.set(key, { axis: line.axis, coord: line.coord, intervals: [] });
      group = groups.get(key);
    }
    group.intervals.push({ ...interval, a: round(interval.a, 4), b: round(interval.b, 4) });
  };
  for (const r of rooms) {
    if (r.points) edgesOf(r.points).forEach(([a, b]) => add(lineOf(a, b), r));
    else {
      add({ axis: "h", coord: r.y, start: r.x, end: r.x + r.w }, r);
      add({ axis: "h", coord: r.y + r.d, start: r.x, end: r.x + r.w }, r);
      add({ axis: "v", coord: r.x, start: r.y, end: r.y + r.d }, r);
      add({ axis: "v", coord: r.x + r.w, start: r.y, end: r.y + r.d }, r);
    }
  }
  return [...groups.values(), ...slanted].flatMap(splitGroup);
}

function splitGroup({ axis, coord, angle, intervals }) {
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
    const line = axis === "s" ? `s${angle}` : axis;
    segments.push({
      axis, coord, ...(axis === "s" && { angle }), start, end, exterior,
      balconyExterior: exterior && covering[0].balcony && !covering[0].shell, ...(exterior && covering[0].shell && { glazed: true }),
      id: `${line}_${round(coord, 3)}_${round(start, 3)}_${round(end, 3)}`,
    });
  }
  return segments;
}

export const wallThickness = (wall, settings) =>
  wall.thickness ?? (wall.balconyExterior || wall.glazed ? WALL.balconyThickness : settings.wallThickness * (wall.exterior ? WALL.exteriorFactor : 1));

/** Проём лежит на той же линии, что и стена. */
export const onWallLine = (opening, wall) => sameLine(opening, wall, WALL.epsilon);
/** Центр проёма приходится на этот участок стены. */
export const onWall = (o, wall) => onWallLine(o, wall) && placeOn(wall, o) >= wall.start && placeOn(wall, o) <= wall.end;
/** Место проёма вдоль стены: у наклонных линий углы и начала отсчёта могут чуть различаться. */
export const placeOn = (wall, o) => (wall.axis === "s" ? project(wall, ...pointAt(o, o.at)).along : o.at);

export function wallAtPoint(x, y, walls) {
  let best = null;
  for (const wall of walls) {
    const { along, across } = project(wall, x, y);
    const at = clamp(along, wall.start, wall.end);
    const dist = Math.hypot(Math.abs(across), along - at);
    if (!best || dist < best.dist) best = { ...wall, at, dist };
  }
  return best;
}

/** Отрезки стены [начало, конец], оставшиеся после вырезания проёмов. */
export function solidSpans(wall, openings, epsilon = 0) {
  const cuts = openings
    .filter((o) => onWallLine(o, wall))
    .map((o) => ({ at: placeOn(wall, o), width: o.width }))
    .filter((o) => o.at + o.width / 2 > wall.start && o.at - o.width / 2 < wall.end)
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

/** Отрезок стены в формате предмета: центр, размеры, поворот. */
export function wallBox(wall, a, b, thickness) {
  const [x, y] = pointAt(wall, (a + b) / 2);
  if (wall.axis === "v") return { x, y, w: thickness, d: b - a, rotation: 0 };
  return { x, y, w: b - a, d: thickness, rotation: wall.axis === "h" ? 0 : wall.angle };
}

/** Сплошные блоки стены. Проёмы от пола вырезаются, если предмет ниже их верха. */
export function wallBlocks(wall, data, height = 0) {
  const thickness = wallThickness(wall, data.settings);
  const passages = data.openings.filter((o) => o.sill <= 0 && o.height >= height).flatMap(passagesOf);
  return solidSpans(wall, passages).map(([a, b]) => wallBox(wall, a, b, thickness));
}


/** Площадь пола за вычетом толщины стен; дверные проёмы считаются полом. */
export function clearFloor(data, rooms = data.rooms.filter((r) => r.kind !== "balcony")) {
  const shapes = { ...data, openings: activeOpenings(data) };
  const blocks = activeWalls(data).flatMap((wall) => wallBlocks(wall, shapes)).map(corners);
  return sum(rooms, (r) => roomArea(r) - sum(triangulate(outline(r)), (triangle) =>
    unionArea(blocks.map((block) => clipConvex(block, triangle)))));
}

/** Концы стен, сгруппированные по общей точке. */
function nodes(walls) {
  const ends = new Map();
  for (const wall of walls) {
    endpoints(wall).forEach(([x, y], i) => {
      const key = `${round(x, 2) + 0}:${round(y, 2) + 0}`;
      if (!ends.has(key)) ends.set(key, { x, y, walls: [], h: {}, v: {} });
      const node = ends.get(key);
      node.walls.push(wall);
      if (wall.axis !== "s") node[wall.axis][i ? "before" : "after"] = wall;
    });
  }
  return [...ends.values()];
}

/**
 * Прямые L-образные углы. Отрезки стен заканчиваются на осевых линиях, поэтому без заполнения
 * на внешнем углу остаётся квадратная выемка размером с половину толщины стены.
 */
export function wallCorners(walls, settings) {
  return nodes(walls).flatMap(({ x, y, h, v, walls: meeting }) => {
    const horizontal = Object.values(h);
    const vertical = Object.values(v);
    if (horizontal.length !== 1 || vertical.length !== 1 || meeting.length !== 2) return [];
    return [{
      x, y,
      w: wallThickness(vertical[0], settings),
      d: wallThickness(horizontal[0], settings),
      walls: [horizontal[0], vertical[0]],
    }];
  });
}
/** Стыки, где сходится наклонная стена: закрываются кругом, потому что прямоугольник туда не встанет. */
export const wallJoints = (walls, settings) =>
  nodes(walls).filter((n) => n.walls.length > 1 && n.walls.some((w) => w.axis === "s")).map((n) => ({
    x: n.x, y: n.y, radius: Math.min(...n.walls.map((w) => wallThickness(w, settings))) / 2, walls: n.walls,
  }));

/** Помещения по обе стороны стены: a — против нормали, b — по нормали. */
export function roomsBeside(wall, data) {
  const reach = wallThickness(wall, data.settings) / 2 + 0.02;
  const at = (side) => {
    const [x, y] = pointAt(wall, middleOf(wall), side * reach);
    return data.rooms.find((r) => contains(r, x, y)) ?? null;
  };
  return { a: at(-1), b: at(1) };
}
/** С какой стороны стены комната: 1 или −1 поперёк стены. Балкон считается улицей, кроме его собственного остекления. */
export function insideOf(o, data, wall = allWalls(data).find((w) => !w.balconyExterior && onWall(o, w))) {
  if (!wall) return 1;
  const { b } = roomsBeside(wall, data);
  return b && !isOutdoor(b) && !(o.glazing === undefined && isBalcony(b)) ? 1 : -1;
}
