/** Мягкие тела: сиденья и матрасы с набивкой, перьевые подушки с острыми уголками. */
import { FACES, faceUv, smoothNormals, Surface } from "./geometry.js";
import { detail } from "./tessellation.js";

const noise = (x, y, z) => Math.sin(x * 21 + z * 9) * Math.cos(y * 17 - z * 13) * 0.5 + Math.sin(x * 9 - y * 11 + z * 23) * 0.5;
/** Точки сгущаются к краям подушки, где кривизна больше. */
const spread = (t) => Math.sin((t - 0.5) * Math.PI * 0.94) / Math.sin(Math.PI * 0.47) / 2;
/** Переводит точку коробки на поверхность подушки. Сдвиг не зависит от грани, поэтому соседние грани сходятся без щелей. */
function softBody(size, r, puff, wrinkle) {
  const radius = Math.min(r, ...size.map((v) => v / 2.05));
  return (p, lift = 0) => {
    const core = p.map((v, k) => Math.max(-size[k] / 2 + radius, Math.min(size[k] / 2 - radius, v)));
    const out = p.map((v, k) => v - core[k]);
    const length = Math.hypot(...out);
    const at = core.map((v, q) => v + (out[q] / length) * radius);
    const wave = wrinkle * noise(at[0], at[1], at[2]) + lift;
    return at.map((v, q) => {
      const swell = [0, 1, 2].reduce((m, o) => (o === q ? m : m * Math.max(0, 1 - (Math.abs(at[o]) / (size[o] / 2)) ** 2.4)), 1) * puff[q] * Math.sign(at[q]);
      return v + swell + (out[q] / length) * wave;
    });
  };
}
const SOFT = { r: 0.05, puff: [0.015, 0.035, 0.015], wrinkle: 0.0016 };
/** Мягкая подушка: набивка выгибает грани, ткань слегка морщит. puff — выпуклость каждой пары граней. */
export function cushion(w, h, d, { r = SOFT.r, puff = SOFT.puff, wrinkle = SOFT.wrinkle, cells = 16 } = {}) {
  const size = [w, h, d];
  const body = softBody(size, r, puff, wrinkle);
  const s = new Surface();
  for (const { n, sign, a, b } of FACES) {
    const count = (k) => Math.ceil(Math.max(Math.min(6, cells), Math.min(cells, Math.round(size[k] / 0.035))) * detail().cells);
    s.grid(count(a), count(b), (i, j) => {
      const p = [0, 0, 0];
      p[n] = (sign * size[n]) / 2;
      p[a] = spread(i) * size[a];
      p[b] = spread(j) * size[b];
      const done = body(p);
      return [done, [0, 0, 1], faceUv(done, n, 0)];
    }, sign > 0);
  }
  return smoothNormals(s.build());
}
/** Кант подушки: шнур лежит точно на ребре между верхом и бортом. side — верхнее (1) или нижнее (−1) ребро. */
export function cushionEdge(w, h, d, side, { r = SOFT.r, puff = SOFT.puff, wrinkle = SOFT.wrinkle } = {}) {
  const body = softBody([w, h, d], r, puff, wrinkle);
  const run = Array.from({ length: 16 }, (_, i) => spread(i / 16));
  const ring = [...run.map((t) => [t, -0.5]), ...run.map((t) => [0.5, t]), ...run.map((t) => [-t, 0.5]), ...run.map((t) => [-0.5, -t])];
  return ring.map(([x, z]) => body([x * w, (side * h) / 2, z * d], 0.0012));
}

/** Лежащая и стоящая перьевая подушка: контур втянут между уголками, к шву набивка сходит на нет. Точки — в долях от −1 до 1. */
function feather(w, h, t, { round = false, pinch = 0.055, chop = 0, flat = 0.44 } = {}) {
  return (x, y, side) => {
    const [a, b] = round ? [x * Math.sqrt(1 - (y * y) / 2), y * Math.sqrt(1 - (x * x) / 2)] : [x * (1 - pinch * (1 - y * y)), y * (1 - pinch * (1 - x * x))];
    const fill = round ? Math.max(0, 1 - a * a - b * b) : Math.max(0, (1 - x * x) * (1 - y * y));
    // Заломы расходятся от уголков, а верх можно примять ребром ладони.
    const crease = 0.018 * Math.sin((x * y > 0 ? x - y : x + y) * 17) * fill * (1 - fill);
    const dent = chop * Math.exp(-((x / 0.3) ** 2)) * Math.max(0, (y + 0.1) / 1.1) ** 2;
    return [(a * w) / 2, (b * h) / 2 - dent * h, side * (t / 2) * (fill ** flat * (1 - 0.1 * y) + crease) * (1 - dent * 1.2)];
  };
}
/** Подушка w × h толщиной t, середина в начале координат. */
export function pillow(w, h, t, { cells = 18, ...shape } = {}) {
  const at = feather(w, h, t, shape);
  const s = new Surface();
  const n = Math.max(8, Math.round(cells * detail().cells));
  for (const side of [-1, 1]) s.grid(n, n, (i, j) => {
    const p = at(spread(j) * 2, spread(i) * 2, side);
    return [p, [0, 0, side], [p[0], p[1]]];
  }, side < 0);
  return smoothNormals(s.build());
}
/** Точки шва такой подушки по кругу: для канта, бахромы и кистей. out — отступ наружу, м. */
export function pillowSeam(w, h, t, shape = {}, per = 14, out = 0) {
  const at = feather(w, h, t, shape);
  const run = Array.from({ length: per }, (_, i) => -1 + (2 * i) / per);
  return [...run.map((q) => [q, -1]), ...run.map((q) => [1, q]), ...run.map((q) => [-q, 1]), ...run.map((q) => [-1, -q])].map(([x, y]) => {
    const [a, b] = at(x, y, 1);
    const l = Math.hypot(a, b) || 1;
    return [a + (a / l) * out, b + (b / l) * out, 0];
  });
}
