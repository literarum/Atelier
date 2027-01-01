/**
 * Углы и стыки стен. Отрезки стен заканчиваются на осевых линиях, поэтому снаружи угла остаётся выемка.
 * Здесь она заполняется до острого угла при любом повороте, толщине и числе сходящихся стен.
 */
import { endpoints } from "./lines.js";
import { signedArea } from "./polygon.js";
import { wallThickness } from "./walls.js";

/** Концы стен ближе этого — один угол: обмер и чертёж редко сводят их точно. */
const SAME_NODE = 0.03;
/** Продолжение стены: поворот меньше этого углом не считается. */
const STRAIGHT = 0.2;
/** Острый угол длиннее этого числа толщин срезается. */
const SPIKE = 3;
/** Заполнение заходит в стены, чтобы на стыке не было волосяной щели. */
const TUCK = 0.01;

/** Концы стен, сгруппированные по общей точке. */
function nodes(walls) {
  const list = [];
  for (const wall of walls) {
    const ends = endpoints(wall);
    ends.forEach(([x, y], end) => {
      let node = list.find((n) => Math.hypot(n.x - x, n.y - y) < SAME_NODE);
      if (!node) list.push((node = { x, y, arms: [] }));
      const [u, v] = ends[1 - end];
      const length = Math.hypot(u - x, v - y) || 1;
      node.arms.push({ wall, end, dir: [(u - x) / length, (v - y) / length] });
    });
  }
  return list.filter((n) => n.arms.length > 1);
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
/** Точка в k метрах вдоль луча на его краю: side 1 — слева по ходу, −1 — справа. */
const edge = ({ dir: [x, y], t }, side, k = 0) => [-y * side * t + x * k, x * side * t + y * k];
/** Где встречаются края двух лучей. */
function meet(a, sideA, b, sideB) {
  const [p, q] = [edge(a, sideA), edge(b, sideB)];
  const det = cross(a.dir, b.dir);
  return edge(a, sideA, cross([q[0] - p[0], q[1] - p[1]], b.dir) / det);
}
/** Насколько грань луча выходит за угол к точке p. Луч из конца стены смотрит против её направления, и стороны меняются местами. */
const faceEnd = (ray, side, p) => ({ wall: ray.wall, end: ray.end, side: ray.end ? -side : side, by: -dot(p, ray.dir) });
const facing = (points) => (signedArea(points) < 0 ? points.toReversed() : points);

/**
 * @returns {{x, y, walls, fills: {points, walls, bare}[], reach: {wall, end, side, by}[], inner: object[]}[]}
 * fills — многоугольники, закрывающие угол; walls у каждого — стены, между которыми он стоит; bare — у заполнения есть свои видимые бока.
 * reach — насколько грань стены (side −1 или 1 поперёк неё) у её конца end (0 — начало, 1 — конец) продолжается до острия.
 * inner — то же для внутренних углов: там by отрицательно, грань начинается дальше конца стены.
 */
export function wallJunctions(walls, settings) {
  return nodes(walls).map(({ x, y, arms }) => {
    const rays = arms.map((a) => ({ ...a, t: wallThickness(a.wall, settings) / 2, turn: Math.atan2(a.dir[1], a.dir[0]) })).sort((a, b) => a.turn - b.turn);
    const fills = [];
    const reach = [];
    const inner = [];
    const fill = (points, pair, bare = false) => fills.push({ points: facing(points.map(([u, v]) => [x + u, y + v])), walls: pair, bare });
    /** Грань луча слева или справа по ходу от угла доходит до точки p. */
    const extend = (ray, side, p) => {
      const face = faceEnd(ray, side, p);
      if (face.by > 0.001) reach.push(face);
    };
    rays.forEach((a, i) => {
      const b = rays[(i + 1) % rays.length];
      const gap = (b.turn - a.turn + 2 * Math.PI) % (2 * Math.PI) || 2 * Math.PI;
      const pair = [a.wall, b.wall];
      const even = Math.abs(a.t - b.t) < 0.002;
      if (Math.abs(gap - Math.PI) < STRAIGHT && !(even && gap > Math.PI + 0.001)) {
        // Толстая стена переходит в тонкую: угол образует толстая с той, что подходит с другой стороны.
        const [thick, thin, side] = a.t > b.t ? [a, b, 1] : [b, a, -1];
        const cross = rays.filter((r) => r !== a && r !== b);
        if (even || !cross.length) return;
        const over = Math.max(...cross.map((r) => r.t));
        const tip = edge(thick, side, -over);
        fill([[0, 0], edge(thick, side, TUCK), tip, edge(thin, -side, over)], [thick.wall, cross[0].wall], true);
        extend(thick, side, tip);
        return;
      }
      if (gap <= Math.PI + 0.001) {
        // Внутренний угол заполнять не нужно, но грани внутри комнаты начинаются от него.
        if (gap < Math.PI - STRAIGHT && gap > STRAIGHT) for (const [ray, side] of [[a, 1], [b, -1]]) inner.push(faceEnd(ray, side, meet(a, 1, b, -1)));
        return;
      }
      const tip = meet(a, 1, b, -1);
      const sharp = Math.hypot(...tip) > SPIKE * 2 * Math.max(a.t, b.t);
      if (sharp) fill([[0, 0], edge(a, 1, TUCK), edge(a, 1), edge(b, -1), edge(b, -1, TUCK)], pair, true);
      // Две стены под заметным углом: заполняется всё пересечение полос, и высокая рядом с низкой заканчивается ровно.
      else if (rays.length === 2 && Math.abs(Math.sin(gap)) > 0.5) {
        const other = meet(a, 1, b, 1);
        fill([tip, other, tip.map((v) => -v), other.map((v) => -v)], pair);
      } else fill([[0, 0], edge(a, 1, TUCK), tip, edge(b, -1, TUCK)], pair);
      if (sharp) return;
      extend(a, 1, tip);
      extend(b, -1, tip);
    });
    return { x, y, walls: arms.map((a) => a.wall), fills, reach, inner };
  });
}

/**
 * Насколько наружная грань каждой стены доходит до края угла: так отделка огибает угол без шва и без чужого столбика.
 * @param inside учесть и внутренние углы: там число отрицательное, грань короче стены
 * @returns {Map} стена → { "-1": [у начала, у конца], 1: […] }
 */
export function cornerReach(walls, settings, inside = false) {
  const map = new Map();
  for (const { wall, end, side, by } of wallJunctions(walls, settings).flatMap((j) => (inside ? [...j.inner, ...j.reach] : j.reach))) {
    const own = map.get(wall) ?? { "-1": [0, 0], 1: [0, 0] };
    own[side][end] = by;
    map.set(wall, own);
  }
  return map;
}
