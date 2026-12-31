/**
 * Раскладка плитки и планок. Тот же рисунок, что строит шейдер материала, но в виде многоугольников:
 * по ним рисуется план и считаются целые и подрезанные плитки. Размеры в метрах, начало — угол помещения.
 */
import { round, sum } from "../core/utils.js";
import { boxOf, clipConvex, signedArea } from "./polygon.js";

/** Сколько плиток помещается в одну текстуру: меньше — заметен повтор, больше — размываются швы. */
const SPAN = 2.4;
const MAX_REPEATS = 24;
const even = (n, step) => Math.max(step, Math.round(n / step) * step);
/** Больше плиток поштучно не считают: мозаика продаётся листами. */
export const MAX_TILES = 6000;

/** Размер участка в метрах, который повторяется без шва при выбранной раскладке. */
export function textureSpan({ lay, tile, size }) {
  if (!lay || lay === "none") return size ?? [1, 1];
  const [w, d] = tile;
  const count = (side, step, least = 1) => Math.min(even(MAX_REPEATS, step), Math.max(least, even(SPAN / side, step)));
  switch (lay) {
    case "brick2": return [w * count(w, 1, 2), d * count(d, 2)];
    case "brick3": return [w * count(w, 1, 2), d * count(d, 3)];
    case "random": case "plank": return [w * count(w, 1, 2), d * count(d, 1, 8)];
    case "strip": return [w, d * count(d, 1, 6)];
    case "herring": {
      const period = 2 * Math.round(w / d) * d;
      const n = count(period, 1, 2);
      return [period * n, period * n];
    }
    case "chevron": return [w * Math.SQRT1_2 * count(w * Math.SQRT1_2, 2), d * Math.SQRT2 * count(d * Math.SQRT2, 1, 8)];
    case "basket": return [w * count(w, 2), w * count(w, 2)];
    case "hex": return [w * count(w, 1, 4), d * 1.5 * count(d * 1.5, 1, 3)];
    case "penny": return [w * count(w, 1, 4), w * Math.sqrt(3) * count(w * Math.sqrt(3), 1, 3)];
    case "scale": return [w * count(w, 1, 4), (w / 2) * count(w / 2, 2, 8)];
    case "pebble": return [w * 20, d * 20];
    default: return [w * count(w, lay === "grid" ? 2 : 1, 2), d * count(d, 2)];
  }
}

/** Псевдослучайное число ряда: повторяет hash из шейдера, иначе план и 3D разошлись бы. */
function hash(x, y) {
  let a = (Math.imul(x + 131 + 1048576, 1664525) + 1013904223) >>> 0;
  let b = (Math.imul(y + 57 + 1048576, 1664525) + 1013904223) >>> 0;
  const mix = () => {
    a = (a + Math.imul(b, 1664525)) >>> 0;
    b = (b + Math.imul(a, 1664525)) >>> 0;
  };
  mix();
  a = (a ^ (a >>> 16)) >>> 0;
  b = (b ^ (b >>> 16)) >>> 0;
  mix();
  return ((a ^ (b >>> 16)) & 0xffffff) / 16777215;
}
const mod = (a, n) => ((a % n) + n) % n;
const rect = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];

/** Прямые ряды: сдвиг ряда r в долях плитки. */
const SHIFTS = {
  grid: () => 0,
  brick2: (r) => mod(r, 2) / 2,
  brick3: (r) => mod(r, 3) / 3,
  random: (r, period) => hash(mod(r, period), 5),
  plank: (r, period) => mod(mod(r, period) * 0.381966, 1) * 0.8 + hash(mod(r, period), 5) * 0.2,
};
const rowsIn = (step, { y0, y1 }) => [Math.floor(y0 / step), Math.ceil(y1 / step)];
function* straight(lay, w, d, box) {
  const period = Math.round(textureSpan({ lay, tile: [w, d] })[1] / d);
  const [from, to] = rowsIn(d, box);
  for (let r = from; r < to; r++) {
    const s = SHIFTS[lay](r, period) * w;
    for (let c = Math.floor((box.x0 + s) / w); c < Math.ceil((box.x1 + s) / w); c++) yield rect(c * w - s, r * d, w, d);
  }
}
const LAYOUTS = {
  *strip(w, d, box) {
    const [from, to] = rowsIn(d, box);
    for (let r = from; r < to; r++) yield rect(box.x0, r * d, box.x1 - box.x0, d);
  },
  /** Ёлочка. */
  *herring(w, d, { x0, y0, x1, y1 }) {
    const k = Math.max(1, Math.round(w / d));
    for (let y = Math.floor(y0 / d) - k; y <= Math.ceil(y1 / d); y++) {
      for (let x = Math.floor(x0 / d) - k; x <= Math.ceil(x1 / d); x++) {
        const s = mod(x - y, 2 * k);
        if (s === 0) yield rect(x * d, y * d, k * d, d);
        else if (s === 2 * k - 1) yield rect(x * d, y * d, d, k * d);
      }
    }
  },
  /** Французская ёлка. */
  *chevron(w, d, { x0, y0, x1, y1 }) {
    const [cw, rh] = [w * Math.SQRT1_2, d * Math.SQRT2];
    for (let c = Math.floor(x0 / cw); c < Math.ceil(x1 / cw); c++) {
      const side = mod(c, 2) < 0.5 ? 1 : -1;
      const drop = (side * cw) / 2;
      for (let r = Math.floor((y0 - cw) / rh); r < Math.ceil((y1 + cw) / rh); r++)
        yield [[c * cw, r * rh - drop], [(c + 1) * cw, r * rh + drop], [(c + 1) * cw, (r + 1) * rh + drop], [c * cw, (r + 1) * rh - drop]];
    }
  },
  /** Корзинка. */
  *basket(w, d, { x0, y0, x1, y1 }) {
    const k = Math.max(1, Math.round(w / d));
    for (let r = Math.floor(y0 / w); r < Math.ceil(y1 / w); r++)
      for (let c = Math.floor(x0 / w); c < Math.ceil(x1 / w); c++)
        for (let i = 0; i < k; i++) yield mod(c + r, 2) ? rect(c * w + (i * w) / k, r * w, w / k, w) : rect(c * w, r * w + (i * w) / k, w, w / k);
  },
  /** Соты. */
  *hex(w, d, { x0, y0, x1, y1 }) {
    const g = [w, d * 1.5];
    for (const half of [0, 0.5])
      for (let r = Math.floor(y0 / g[1]) - 1; r <= Math.ceil(y1 / g[1]); r++)
        for (let c = Math.floor(x0 / g[0]) - 1; c <= Math.ceil(x1 / g[0]); c++) {
          const [x, y] = [(c + half) * g[0], (r + half) * g[1]];
          yield [[0, -d / 2], [w / 2, -d / 4], [w / 2, d / 4], [0, d / 2], [-w / 2, d / 4], [-w / 2, -d / 4]].map(([a, b]) => [x + a, y + b]);
        }
  },
};
/** Плитки, которые попадают в прямоугольник box, в системе координат рисунка. */
function* pattern(lay, [w, d], box) {
  const edges = { x0: box.x, y0: box.y, x1: box.x + box.w, y1: box.y + box.d };
  if (SHIFTS[lay]) yield* straight(lay, w, d, edges);
  else if (LAYOUTS[lay]) yield* LAYOUTS[lay](w, d, edges);
}
/** Раскладки, для которых рисунок состоит из прямых плиток; остальные продаются листами. */
export const countable = (lay) => lay in SHIFTS || lay in LAYOUTS;

const turner = (angle) => {
  const a = (angle * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return { in: ([x, y]) => [c * x + s * y, c * y - s * x], out: ([x, y]) => [c * x - s * y, s * x + c * y] };
};

/**
 * Плитки поверх участка. @param s {{lay, tile, angle, shift}} @param shape выпуклые части участка от начала раскладки
 * @returns {number[][][] | null} многоугольники в координатах участка либо null, если их слишком много
 */
export function tilesOver(s, shape) {
  const { lay, tile, angle = 0, shift = [0, 0] } = s;
  if (!countable(lay) || !shape.length) return null;
  const turn = turner(angle);
  const box = boxOf(shape.flat().map(turn.in).map(([x, y]) => [x + shift[0], y + shift[1]]));
  const each = tile[0] * tile[1];
  if ((box.w * box.d) / each > MAX_TILES * 2) return null;
  const list = [];
  for (const points of pattern(lay, tile, box)) list.push(points.map(([x, y]) => turn.out([x - shift[0], y - shift[1]])));
  return list;
}

const TOUCH = 0.0000005;
/**
 * Сколько плиток нужно. holes — проёмы, которые плитка обходит.
 * narrow — самая узкая подрезка: доля меньшей стороны плитки. @returns {{whole, cut, area, narrow, list} | null}
 */
export function countTiles(s, shape, holes = []) {
  const tiles = tilesOver(s, shape);
  if (!tiles) return null;
  const turn = turner(s.angle ?? 0);
  const least = Math.min(...s.tile);
  let [whole, cut, area, narrow] = [0, 0, 0, 1];
  const list = [];
  for (const tile of tiles) {
    const full = Math.abs(signedArea(tile));
    const parts = shape.map((part) => clipConvex(tile, part)).filter((p) => p.length > 2);
    let left = sum(parts, (p) => Math.abs(signedArea(p)));
    if (left < TOUCH) continue;
    for (const hole of holes) left -= sum(parts, (p) => { const q = clipConvex(p, hole); return q.length > 2 ? Math.abs(signedArea(q)) : 0; });
    if (left < full * 0.004) continue;
    area += left;
    const isWhole = left > full * 0.996;
    if (isWhole) whole++;
    else {
      cut++;
      if (!holes.length) {
        const b = boxOf(parts.flat().map(turn.in));
        narrow = Math.min(narrow, Math.min(b.w, b.d) / least);
      }
    }
    list.push({ points: tile, whole: isWhole });
  }
  return { whole, cut, area, narrow: Math.min(1, narrow), list };
}

/** Сдвиг, при котором подрезка у противоположных стен одинаковая и как можно шире. */
export function centredShift({ tile, lay, angle = 0 }, box) {
  if (angle % 90 !== 0) return [0, 0];
  const turned = Math.abs(angle % 180) === 90;
  const [w, d] = turned ? [box.d, box.w] : [box.w, box.d];
  const step = lay === "herring" ? [2 * Math.round(tile[0] / tile[1]) * tile[1], 2 * Math.round(tile[0] / tile[1]) * tile[1]] : lay === "basket" ? [tile[0], tile[0]]
    : lay === "chevron" ? [tile[0] * Math.SQRT1_2, tile[1] * Math.SQRT2] : lay === "hex" ? [tile[0], tile[1] * 1.5] : tile;
  const best = (length, side) => {
    const rest = (length / 2) % side;
    // Либо шов, либо середина плитки приходится на ось помещения — выбирается более широкая подрезка.
    const onJoint = rest;
    const onMiddle = (length / 2 + side / 2) % side;
    return round(onJoint >= onMiddle ? side - onJoint : side - onMiddle, 4) % side;
  };
  return [best(w, step[0]), best(d, step[1])];
}
