/** Замкнутые области между отрезками: так из линий стен получаются помещения. */
import { signedArea } from "./polygon.js";

const SQUARE = 0.07;
const REACH = 0.22;
const SNAP = 0.05;
const DOOR = [0.45, 2.2];

/** Почти прямые линии выравниваются, близкие параллельные сводятся на одну координату. */
function straighten(segments) {
  const list = segments.map(([a, b]) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const length = Math.hypot(dx, dy);
    const axis = Math.abs(dy) < length * SQUARE ? 1 : Math.abs(dx) < length * SQUARE ? 0 : -1;
    if (axis < 0) return { axis, a, b };
    const level = (a[axis] + b[axis]) / 2;
    const other = 1 - axis;
    return { axis, level, low: Math.min(a[other], b[other]), high: Math.max(a[other], b[other]) };
  });
  for (const axis of [0, 1]) {
    const same = list.filter((s) => s.axis === axis).sort((p, q) => p.level - q.level);
    for (let i = 0; i < same.length;) {
      let j = i + 1;
      while (j < same.length && same[j].level - same[i].level < SNAP) j++;
      const group = same.slice(i, j);
      const weight = group.reduce((t, s) => t + s.high - s.low, 0);
      const level = group.reduce((t, s) => t + s.level * (s.high - s.low), 0) / weight;
      group.forEach((s) => (s.level = level));
      i = j;
    }
  }
  return list;
}
/** Разрывы на одной прямой — дверные проёмы: линия достраивается, а место запоминается. */
function bridges(list) {
  const gaps = [];
  for (const axis of [0, 1]) {
    const levels = new Map();
    for (const s of list.filter((q) => q.axis === axis)) levels.set(s.level.toFixed(4), [...(levels.get(s.level.toFixed(4)) ?? []), s]);
    for (const same of levels.values()) {
      same.sort((p, q) => p.low - q.low);
      let end = same[0].high;
      for (const s of same.slice(1)) {
        const width = s.low - end;
        if (width >= DOOR[0] && width <= DOOR[1]) gaps.push({ axis, level: s.level, low: end, high: s.low, width });
        end = Math.max(end, s.high);
      }
    }
  }
  return gaps;
}
const ends = (s, extra = 0) => {
  if (s.axis === 1) return [[s.low - extra, s.level], [s.high + extra, s.level]];
  if (s.axis === 0) return [[s.level, s.low - extra], [s.level, s.high + extra]];
  const length = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
  const [ux, uy] = [(s.b[0] - s.a[0]) / length, (s.b[1] - s.a[1]) / length];
  return [[s.a[0] - ux * extra, s.a[1] - uy * extra], [s.b[0] + ux * extra, s.b[1] + uy * extra]];
};

/**
 * @param bridge достраивать ли разрывы: в чертежах стена прерывается у двери, а в скане идёт сплошной
 * @returns {{faces: [number, number][][], gaps: {at, width}[]}}
 */
export function facesOf(segments, { bridge = false } = {}) {
  const list = straighten(segments);
  const gaps = bridge ? bridges(list) : [];
  // Линии немного удлиняются, чтобы углы сошлись; торчащие хвосты потом отрезаются.
  const lines = [...list, ...gaps].map((s) => ends(s, REACH));
  const cuts = lines.map(() => [0, 1]);
  for (let i = 0; i < lines.length; i++)
    for (let j = i + 1; j < lines.length; j++) {
      const [[a, b], [c, d]] = [lines[i], lines[j]];
      const [rx, ry, sx, sy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
      const cross = rx * sy - ry * sx;
      const [qx, qy] = [c[0] - a[0], c[1] - a[1]];
      if (Math.abs(cross) > 1e-9) {
        const [t, u] = [(qx * sy - qy * sx) / cross, (qx * ry - qy * rx) / cross];
        if (t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) (cuts[i].push(t), cuts[j].push(u));
      } else if (Math.abs(qx * ry - qy * rx) < 1e-9 * Math.hypot(rx, ry)) {
        // Наложение на одной прямой: концы каждой линии режут другую.
        const [rr, ss] = [rx * rx + ry * ry, sx * sx + sy * sy];
        for (const p of [c, d]) cuts[i].push(((p[0] - a[0]) * rx + (p[1] - a[1]) * ry) / rr);
        for (const p of [a, b]) cuts[j].push(((p[0] - c[0]) * sx + (p[1] - c[1]) * sy) / ss);
      }
    }
  const nodes = new Map();
  const node = ([x, y]) => {
    const key = `${Math.round(x * 500)},${Math.round(y * 500)}`;
    if (!nodes.has(key)) nodes.set(key, { key, x, y, next: new Map() });
    return nodes.get(key);
  };
  lines.forEach(([a, b], i) => {
    const at = cuts[i].filter((t) => t >= -1e-9 && t <= 1 + 1e-9).sort((p, q) => p - q);
    let last = node(a);
    for (const t of at) {
      const n = node([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      if (n !== last) (n.next.set(last.key, last), last.next.set(n.key, n));
      last = n;
    }
  });
  const loose = [...nodes.values()].filter((n) => n.next.size === 1);
  while (loose.length) {
    const n = loose.pop();
    for (const other of n.next.values()) {
      other.next.delete(n.key);
      if (other.next.size === 1) loose.push(other);
    }
    n.next.clear();
  }
  return { faces: trace(nodes), gaps: gaps.map((g) => ({ width: g.width, at: g.axis === 1 ? [(g.low + g.high) / 2, g.level] : [g.level, (g.low + g.high) / 2] })) };
}
/** Обход областей: на каждом узле поворот к ближайшему ребру по часовой стрелке. */
function trace(nodes) {
  const angle = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
  const order = new Map([...nodes.values()].map((n) => [n.key, [...n.next.values()].sort((p, q) => angle(n, p) - angle(n, q))]));
  const seen = new Set();
  const faces = [];
  for (const start of nodes.values())
    for (const first of start.next.values()) {
      if (seen.has(`${start.key}|${first.key}`)) continue;
      const points = [];
      let [from, to] = [start, first];
      while (!seen.has(`${from.key}|${to.key}`)) {
        seen.add(`${from.key}|${to.key}`);
        points.push([from.x, from.y]);
        const around = order.get(to.key);
        const next = around[(around.indexOf(from) - 1 + around.length) % around.length];
        [from, to] = [to, next];
      }
      // Внешняя граница обходится в обратную сторону, поэтому её площадь отрицательна.
      if (points.length >= 3 && signedArea(points) > 0) faces.push(points);
    }
  return faces;
}
