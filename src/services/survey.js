/**
 * Обмер помещения. Два способа:
 *   turns — прямоугольный обход: длина стены и поворот направо или налево;
 *   diagonals — стены и диагонали из первого угла: форма восстанавливается по треугольникам.
 * Расстояния снимаются между стенами, а помещения модели построены по осям, поэтому контур расширяется
 * на половину толщины каждой стены.
 */
import { WALL } from "../core/constants.js";
import { finite, round } from "../core/utils.js";
import { outline } from "./geometry.js";
import { lineOf, sameLine } from "./lines.js";
import { edgesOf, isSimple, offsetEdges } from "./polygon.js";
import { moveWall, setPoints } from "./reshape.js";
import { allWalls, wallThickness } from "./walls.js";

/** Невязка, которую обычно даёт рулетка; больше — вероятна ошибка в одном из размеров. */
const FINE_GAP = 0.03;
const MAX_RELATIVE_GAP = 0.05;
const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Обход под прямыми углами. Невязка распределяется по стенам пропорционально длине. */
export function contourByTurns(steps) {
  if (steps.length < 4) throw Error("Нужно не меньше четырёх стен");
  if (steps.some((s) => !finite(s.length) || s.length <= 0)) throw Error("Заполните длину каждой стены");
  const right = steps.filter((s) => s.turn === "right").length;
  if (right - (steps.length - right) !== 4) throw Error("Повороты не замыкают контур: направо должно быть на четыре больше, чем налево");
  let direction = 0;
  const vectors = steps.map((s) => {
    const vector = [[1, 0], [0, 1], [-1, 0], [0, -1]][direction].map((v) => v * s.length);
    direction = (direction + (s.turn === "right" ? 1 : 3)) % 4;
    return vector;
  });
  const gap = vectors.reduce((total, v) => [total[0] + v[0], total[1] + v[1]], [0, 0]);
  for (const axis of [0, 1]) {
    const total = vectors.reduce((sum, v) => sum + Math.abs(v[axis]), 0);
    for (const v of vectors) v[axis] -= (gap[axis] * Math.abs(v[axis])) / total;
  }
  const points = [[0, 0]];
  for (const [dx, dy] of vectors.slice(0, -1)) points.push([points.at(-1)[0] + dx, points.at(-1)[1] + dy]);
  return checked(points, Math.hypot(...gap), steps.reduce((sum, s) => sum + s.length, 0));
}

/** Стены 1–2, 2–3, … и диагонали 1–3, 1–4, … Подходит, когда из первого угла видны все остальные. */
export function contourByDiagonals(sides, diagonals) {
  const n = sides.length;
  if (n < 3) throw Error("Нужно не меньше трёх стен");
  if (diagonals.length !== n - 3) throw Error(`Нужно диагоналей: ${n - 3}`);
  if ([...sides, ...diagonals].some((v) => !finite(v) || v <= 0)) throw Error("Заполните все стены и диагонали");
  const reach = [sides[0], ...diagonals, sides[n - 1]];
  const points = [[0, 0], [sides[0], 0]];
  let angle = 0;
  for (let i = 1; i < n - 1; i++) {
    const [a, b, c] = [reach[i - 1], reach[i], sides[i]];
    const cosine = (a * a + b * b - c * c) / (2 * a * b);
    if (Math.abs(cosine) >= 1) throw Error(`Размеры ${i}–${i + 1}–${i + 2} не складываются в треугольник: проверьте стену ${i + 1} и диагонали`);
    angle += Math.acos(cosine);
    points.push([b * Math.cos(angle), b * Math.sin(angle)]);
  }
  return checked(points, 0, sides.reduce((sum, s) => sum + s, 0));
}
/** Расхождение контрольной диагонали 2–4 четырёхугольника с построенной. */
export const controlGap = (points, measured) => Math.abs(length(points[1], points[3]) - measured);

function checked(points, gap, total) {
  if (gap > total * MAX_RELATIVE_GAP) throw Error(`Контур не сходится на ${round(gap * 100, 1)} см. Проверьте размеры`);
  if (!isSimple(points)) throw Error("Контур пересекает сам себя. Проверьте размеры и повороты");
  return { points, gap, suspicious: gap > FINE_GAP };
}

/** Толщина стены, на которой лежит каждое ребро контура; для новых стен — наружная. */
function edgeThickness(points, data) {
  const walls = allWalls(data);
  return edgesOf(points).map(([a, b]) => {
    const line = lineOf(a, b);
    const same = walls.filter((w) => sameLine(line, w) && Math.min(w.end, line.end) - Math.max(w.start, line.start) > 0.05);
    const wall = same.sort((p, q) => q.end - q.start - (p.end - p.start))[0];
    return wall ? wallThickness(wall, data.settings) : data.settings.wallThickness * WALL.exteriorFactor;
  });
}
/** Контур в чистоте: внутренние грани стен помещения. */
export function clearOutline(room, data) {
  const points = outline(room);
  return offsetEdges(points, edgeThickness(points, data).map((t) => -t / 2));
}
/** Ширина и глубина прямоугольной комнаты между стенами. */
export function clearSize(room, data) {
  const [a, b, , d] = clearOutline(room, data);
  return { w: length(a, b), d: length(a, d) };
}

const isRectangle = (points) => points.length === 4 && points.every((p, i) => {
  const [a, b] = [points.at(i - 1), points[(i + 1) % 4]];
  return Math.abs((a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1])) < 1e-6;
});
const contourWall = (room, index, data) => {
  const edge = lineOf(...edgesOf(outline(room))[index]);
  return allWalls(data).find((w) => !w.free && sameLine(edge, w) && Math.min(w.end, edge.end) - Math.max(w.start, edge.start) > 0.05);
};

/**
 * Применяет обмер к существующему помещению. У прямоугольной комнаты двигаются правая и нижняя стены,
 * поэтому соседи остаются примкнутыми; другая форма заменяет контур целиком.
 * @param contour внутренний контур из contourBy…
 */
export function applySurvey(data, roomId, contour) {
  let next = data;
  const current = () => next.rooms.find((r) => r.id === roomId);
  const room = current();
  if (isRectangle(contour.points) && !room.points) {
    const target = { w: length(contour.points[0], contour.points[1]), d: length(contour.points[1], contour.points[2]) };
    for (const [size, index] of [["w", 1], ["d", 2]]) {
      // Вторая итерация учитывает, что после сдвига стена могла стать внутренней и сменить толщину.
      for (let step = 0; step < 2; step++) {
        const delta = target[size] - clearSize(current(), next)[size];
        const wall = contourWall(current(), index, next);
        if (wall && Math.abs(delta) > 0.0005) next = moveWall(next, wall, wall.axis === "v" ? -delta : delta);
      }
    }
  } else {
    next = structuredClone(data);
    const [ox, oy] = clearOutline(room, data)[0];
    const [px, py] = contour.points[0];
    placeContour(current(), contour.points.map(([x, y]) => [x - px + ox, y - py + oy]), next);
  }
  if (next === data) next = structuredClone(data);
  Object.assign(current(), { survey: { points: contour.points.map((p) => p.map((v) => round(v, 4))), gap: round(contour.gap, 4), at: new Date().toISOString() } });
  next.meta = { ...next.meta, scaleStatus: next.rooms.every((r) => r.survey) ? "surveyed" : "partly-surveyed" };
  return next;
}
/** Внутренний контур → контур по осям стен. */
export function placeContour(room, inner, data) {
  let points = offsetEdges(inner, inner.map(() => (data.settings.wallThickness * WALL.exteriorFactor) / 2));
  for (let step = 0; step < 2; step++) {
    const others = { ...data, rooms: data.rooms.filter((r) => r.id !== room.id).concat({ ...room, ...asRoom(points) }) };
    points = offsetEdges(inner, edgeThickness(points, others).map((t) => t / 2));
  }
  setPoints(room, points);
  // Прямоугольнику по осям точки не нужны: без них доступны размеры между стенами и сдвиг границы.
  if (isRectangle(points) && Math.abs(points[0][1] - points[1][1]) < 1e-6) delete room.points;
}
const asRoom = (points) => {
  const probe = {};
  setPoints(probe, points);
  return probe;
};

/** Помещения, где модель разошлась с обмером: например, общая стена двух комнат не может стоять в двух местах. */
export function surveyConflicts(data) {
  return data.rooms.filter((r) => r.survey?.points).flatMap((room) => {
    const model = clearOutline(room, data);
    const { points } = room.survey;
    if (model.length !== points.length) return [{ room, difference: null }];
    const difference = Math.max(...edgesOf(points).map(([a, b], i) => {
      const [p, q] = edgesOf(model)[i];
      return Math.abs(length(a, b) - length(p, q));
    }));
    return difference > 0.01 ? [{ room, difference }] : [];
  });
}
