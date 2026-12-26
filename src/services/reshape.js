/** Изменение формы: перенос стен и вершин вместе со всем, что к ним прикреплено. */
import { LIMITS, WALL } from "../core/constants.js";
import { deep, round } from "../core/utils.js";
import { outline } from "./geometry.js";
import { endpoints, frame, lineFields, lineOf, middleOf, pointAt, project, sameLine } from "./lines.js";
import { checkOpening, fitIntoWall, markEstimated } from "./openings.js";
import { boxOf, distanceToSegment, edgesOf } from "./polygon.js";
import { projectValid } from "./validation.js";
import { allWalls } from "./walls.js";

const ON_EDGE = 0.004;
/** Насколько проём может отодвинуться от угла, который на него наехал. */
const MAX_OPENING_SHIFT = 0.6;
const OPENING_GAP = 0.05;

/** Габарит помещения произвольной формы всегда следует за вершинами. */
export function setPoints(room, points) {
  room.points = points.map((p) => p.map((v) => round(v, 6)));
  const box = boxOf(room.points);
  for (const key of ["x", "y", "w", "d"]) room[key] = round(box[key], 6);
}
export const toPolygon = (room) => setPoints(room, outline(room));

const allEdges = (rooms) => rooms.flatMap((r) => edgesOf(outline(r)));

/** Меняет помещения функцией mutate и переносит проёмы, свойства стен и перегородки вслед за границами. */
export function reshape(data, mutate) {
  const before = allEdges(data.rooms);
  mutate(data.rooms);
  const after = allEdges(data.rooms);
  const moved = before.flatMap((from, i) => {
    const to = after[i];
    const same = from.every((p, k) => Math.hypot(p[0] - to[k][0], p[1] - to[k][1]) < 1e-9);
    return same ? [] : [{ from, to, line: lineOf(...from), target: lineOf(...to) }];
  });
  for (const o of data.openings) moveOpening(o, moved);
  for (const w of data.walls ?? []) moveWallItem(w, moved);
  if (moved.length) keepOpenings(data);
  return data;
}

function moveOpening(o, moved) {
  const [x, y] = pointAt(o, o.at);
  const edge = moved.find((e) => sameLine(o, e.line) && distanceToSegment(x, y, e.from) < ON_EDGE);
  if (!edge) return;
  if (edge.target.axis === edge.line.axis && o.axis !== "s") {
    if (Math.abs(edge.target.coord - o.coord) < 1e-6) return;
    o.coord = edge.target.coord;
  } else {
    const { from: [p, q], to: [p2, q2] } = edge;
    const t = Math.hypot(x - p[0], y - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1]);
    const { axis, coord, angle } = edge.target;
    Object.assign(o, { axis, coord });
    if (axis === "s") o.angle = angle;
    else delete o.angle;
    o.at = round(project(edge.target, p2[0] + (q2[0] - p2[0]) * t, p2[1] + (q2[1] - p2[1]) * t).along, 6);
  }
  markEstimated(o);
}

/** Стена подошла к двери вплотную — дверь сдвигается ровно настолько, чтобы остался простенок. */
function keepOpenings(data) {
  const walls = allWalls(data).filter((w) => !w.balconyExterior);
  for (const o of data.openings) {
    if (!checkOpening(o, walls)) continue;
    const { at } = o;
    fitIntoWall(o, walls);
    if (Math.abs(o.at - at) > MAX_OPENING_SHIFT) o.at = at;
    if (checkOpening(o, walls)) throw Error(NO_ROOM);
    markEstimated(o);
    pushNeighbour(o, Math.sign(o.at - at), data.openings, walls);
  }
}
const NO_ROOM = "Дверь или окно не помещается в новую стену. Сначала передвиньте проём";
/** Сдвинутый проём отодвигает соседний на той же стене. */
function pushNeighbour(o, direction, openings, walls) {
  for (const other of openings) {
    const gap = (o.width + other.width) / 2 + OPENING_GAP;
    if (other === o || !sameLine(o, other) || Math.abs(other.at - o.at) >= gap - 0.005 || (other.at - o.at) * direction <= 0) continue;
    other.at = round(o.at + direction * gap);
    if (checkOpening(other, walls)) throw Error(NO_ROOM);
    markEstimated(other);
    pushNeighbour(other, direction, openings, walls);
  }
}

function moveWallItem(wall, moved) {
  const middle = pointAt(wall, middleOf(wall));
  const own = !wall.free && moved.find((e) => sameLine(wall, e.line) && distanceToSegment(...middle, e.from) < ON_EDGE);
  const ends = endpoints(wall).map((point) => {
    if (own) return along(point, own);
    const edge = moved.find((e) => !sameLine(wall, e.line) && distanceToSegment(...point, e.from) < ON_EDGE);
    return edge ? meet(wall, edge.target, point) : point;
  });
  if (Math.hypot(ends[0][0] - ends[1][0], ends[0][1] - ends[1][1]) < 0.02) return;
  delete wall.angle;
  Object.assign(wall, lineFields(lineOf(...ends)));
}
/** Та же доля длины на перемещённом ребре. */
function along([x, y], { from: [p, q], to: [p2, q2] }) {
  const length = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
  const t = ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / length;
  return [p2[0] + (q2[0] - p2[0]) * t, p2[1] + (q2[1] - p2[1]) * t];
}
/** Стена, упиравшаяся в сдвинутую границу, дотягивается до её нового места. */
function meet(wall, target, point) {
  const [a, b] = [frame(wall), frame(target)];
  const det = a.along[0] * b.along[1] - a.along[1] * b.along[0];
  if (Math.abs(det) < 1e-3) return point;
  const [dx, dy] = [b.base[0] - a.base[0], b.base[1] - a.base[1]];
  return pointAt(wall, (dx * b.along[1] - dy * b.along[0]) / det);
}

/** Рёбра помещений, которые нельзя разъединить со стеной: общая прямая и цепочка перекрытий. */
function wallGroup(rooms, wall) {
  const edges = rooms.flatMap((room) => edgesOf(outline(room)).map((edge, index) => ({ room, index, line: lineOf(...edge) })))
    .filter((e) => sameLine(e.line, wall));
  let [start, end] = [wall.start, wall.end];
  const group = new Set();
  for (let size = -1; size !== group.size;) {
    size = group.size;
    for (const e of edges) {
      if (group.has(e) || Math.min(e.line.end, end) - Math.max(e.line.start, start) < 0.01) continue;
      group.add(e);
      [start, end] = [Math.min(start, e.line.start), Math.max(end, e.line.end)];
    }
  }
  return [...group];
}

/** Двигает стену поперёк себя на delta метров. Соседние помещения меняют размер. @returns новый проект */
export function moveWall(source, wall, delta) {
  const data = deep(source);
  if (wall.free) {
    const item = data.walls.find((w) => w.id === wall.id);
    for (const o of data.openings) {
      if (sameLine(o, item) && o.at >= item.start && o.at <= item.end) {
        o.coord = round(o.coord + delta, 6);
        markEstimated(o);
      }
    }
    item.coord = round(item.coord + delta, 6);
    return projectValid(data);
  }
  const [nx, ny] = frame(wall).across;
  reshape(data, (rooms) => {
    for (const { room, index } of wallGroup(rooms, wall)) {
      if (room.points) {
        const next = (index + 1) % room.points.length;
        setPoints(room, room.points.map(([x, y], i) => (i === index || i === next ? [x + nx * delta, y + ny * delta] : [x, y])));
        continue;
      }
      // Рёбра прямоугольника: верх, право, низ, лево. Знак нормали у вертикальных стен обратный.
      const shift = wall.axis === "v" ? -delta : delta;
      const [axis, size] = index % 2 ? ["x", "w"] : ["y", "d"];
      const [low, high] = [room[axis], room[axis] + room[size]];
      const isLow = index === 0 || index === 3;
      const [a, b] = isLow ? [low + shift, high] : [low, high + shift];
      if (b - a < LIMITS.minRoomSide) throw Error("Стена сделает помещение слишком узким");
      room[axis] = round(a, 6);
      room[size] = round(b - room[axis], 6);
    }
  });
  data.meta = { ...data.meta, scaleStatus: "user-adjusted-estimate" };
  return projectValid(data);
}

/** Переносит вершину; у соседних помещений произвольной формы двигается та же вершина. */
export function moveVertex(source, roomId, index, point) {
  const data = deep(source);
  const room = data.rooms.find((r) => r.id === roomId);
  const [x, y] = room.points[index];
  reshape(data, (rooms) => {
    for (const r of rooms.filter((item) => item.points)) {
      if (r.points.some((p) => Math.hypot(p[0] - x, p[1] - y) < WALL.epsilon)) {
        setPoints(r, r.points.map((p) => (Math.hypot(p[0] - x, p[1] - y) < WALL.epsilon ? point : p)));
      }
    }
  });
  return projectValid(data);
}
export function insertVertex(room, edgeIndex, point) {
  if (!room.points) toPolygon(room);
  setPoints(room, room.points.toSpliced(edgeIndex + 1, 0, point));
}
export function removeVertex(room, index) {
  if ((room.points?.length ?? 0) <= 3) throw Error("У помещения должно остаться не меньше трёх углов");
  setPoints(room, room.points.toSpliced(index, 1));
}

/** Сдвигает помещение целиком. */
export function moveRoom(room, dx, dy) {
  if (room.points) setPoints(room, room.points.map(([x, y]) => [x + dx, y + dy]));
  else Object.assign(room, { x: round(room.x + dx, 6), y: round(room.y + dy, 6) });
}
/** Меняет габарит помещения произвольной формы, сохраняя левый верхний угол. */
export function resizeRoom(room, w, d) {
  setPoints(room, room.points.map(([x, y]) => [room.x + ((x - room.x) * w) / room.w, room.y + ((y - room.y) * d) / room.d]));
}
