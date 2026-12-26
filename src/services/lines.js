/**
 * Положение на прямой стены. Стена и проём хранят не точки, а прямую и место на ней:
 *   axis "h" — y = coord, место вдоль X;
 *   axis "v" — x = coord, место вдоль Y;
 *   axis "s" — наклонная: angle (градусы, 0…180), coord — расстояние прямой от начала координат по нормали.
 */
import { round } from "../core/utils.js";

const FLAT = 1e-4;
const DEGREE = Math.PI / 180;

/** Прямая через две точки и отрезок [start, end] на ней. */
export function lineOf([x1, y1], [x2, y2]) {
  const span = (a, b) => ({ start: Math.min(a, b), end: Math.max(a, b) });
  if (Math.abs(y1 - y2) < FLAT) return { axis: "h", coord: y1, ...span(x1, x2) };
  if (Math.abs(x1 - x2) < FLAT) return { axis: "v", coord: x1, ...span(y1, y2) };
  const degrees = Math.atan2(y2 - y1, x2 - x1) / DEGREE;
  const angle = round(degrees < 0 ? degrees + 180 : degrees, 4);
  const [c, s] = [Math.cos(angle * DEGREE), Math.sin(angle * DEGREE)];
  const coord = ((y1 + y2) * c - (x1 + x2) * s) / 2;
  return { axis: "s", angle, coord, ...span(x1 * c + y1 * s, x2 * c + y2 * s) };
}

/** Начало отсчёта, направление вдоль и поперёк. Знак «поперёк» совпадает со стороной открывания двери. */
export function frame({ axis, coord, angle = 0 }) {
  if (axis === "h") return { base: [0, coord], along: [1, 0], across: [0, 1], radians: 0 };
  if (axis === "v") return { base: [coord, 0], along: [0, 1], across: [-1, 0], radians: Math.PI / 2 };
  const radians = angle * DEGREE;
  const [c, s] = [Math.cos(radians), Math.sin(radians)];
  return { base: [-s * coord, c * coord], along: [c, s], across: [-s, c], radians };
}
export function pointAt(item, t, across = 0) {
  const f = frame(item);
  return [0, 1].map((i) => f.base[i] + f.along[i] * t + f.across[i] * across);
}
/** Координаты точки относительно прямой. */
export function project(item, x, y) {
  const { base, along, across } = frame(item);
  const [dx, dy] = [x - base[0], y - base[1]];
  return { along: dx * along[0] + dy * along[1], across: dx * across[0] + dy * across[1] };
}
export const middleOf = (item) => item.at ?? (item.start + item.end) / 2;
export const endpoints = (item) => [pointAt(item, item.start), pointAt(item, item.end)];
export const openingCenter = (o) => pointAt(o, o.at);

export function sameLine(a, b, tolerance = 0.001) {
  if (a.axis !== b.axis) return false;
  if (a.axis !== "s") return Math.abs(a.coord - b.coord) < tolerance;
  const turn = Math.abs(a.angle - b.angle);
  // Наклонные прямые сравниваются у самого элемента: малая ошибка угла растёт с расстоянием от начала координат.
  return Math.min(turn, 180 - turn) < 0.2 && Math.abs(project(b, ...pointAt(a, middleOf(a))).across) < Math.max(0.004, tolerance);
}

/** Прямая и отрезок без лишних полей — для записи в проект. */
export const lineFields = ({ axis, coord, angle, start, end }) => ({
  axis, coord: round(coord, 6), ...(axis === "s" && { angle }), start: round(start, 6), end: round(end, 6),
});
