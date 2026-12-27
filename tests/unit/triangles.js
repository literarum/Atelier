/** Расстояние между треугольниками в пространстве. Треугольник — девять чисел подряд. */
const at = (t, i) => [t[i * 3], t[i * 3 + 1], t[i * 3 + 2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const along = (a, d, t) => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
const unit = (v) => Math.min(1, Math.max(0, v));

/** Квадрат расстояния между отрезками a…a+u и b…b+v. */
function edges(a, u, b, v) {
  const r = sub(a, b);
  const [uu, vv, uv, ur, vr] = [dot(u, u), dot(v, v), dot(u, v), dot(u, r), dot(v, r)];
  const flat = uu * vv - uv * uv;
  let s = flat > 1e-18 ? unit((uv * vr - ur * vv) / flat) : 0;
  const t = vv > 1e-18 ? unit((uv * s + vr) / vv) : 0;
  s = uu > 1e-18 ? unit((uv * t - ur) / uu) : 0;
  const d = sub(along(a, u, s), along(b, v, t));
  return dot(d, d);
}
/** Лежит ли проекция точки внутри треугольника с вершиной o и сторонами e, f. */
function covers(p, o, e, f, n, nn) {
  const q = sub(p, o);
  const [s, t] = [dot(cross(q, f), n) / nn, dot(cross(e, q), n) / nn];
  return s >= 0 && t >= 0 && s + t <= 1;
}
/** Подходит ли вершина или ребро одного треугольника к середине другого ближе, чем на gap. */
function pierces(a, b, gap) {
  const [o, e, f] = [at(b, 0), sub(at(b, 1), at(b, 0)), sub(at(b, 2), at(b, 0))];
  const n = cross(e, f);
  const nn = dot(n, n);
  if (nn < 1e-24) return false;
  const size = Math.sqrt(nn);
  const high = [0, 1, 2].map((i) => dot(sub(at(a, i), o), n) / size);
  for (let i = 0; i < 3; i++) {
    const [p, q] = [at(a, i), at(a, (i + 1) % 3)];
    const [h, g] = [high[i], high[(i + 1) % 3]];
    if (Math.abs(h) <= gap && covers(p, o, e, f, n, nn)) return true;
    if (h * g < 0 && covers(along(p, sub(q, p), h / (h - g)), o, e, f, n, nn)) return true;
  }
  return false;
}
/** Не дальше ли треугольники друг от друга, чем gap. */
export function close(a, b, gap) {
  if (pierces(a, b, gap) || pierces(b, a, gap)) return true;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
    if (edges(at(a, i), sub(at(a, (i + 1) % 3), at(a, i)), at(b, j), sub(at(b, (j + 1) % 3), at(b, j))) <= gap * gap) return true;
  return false;
}
