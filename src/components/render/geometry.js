/** Детали мебели: у каждой настоящие скругления и развёртка в метрах, поэтому текстуры ложатся в натуральную величину. */
import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Matrix4, ShapeUtils, Vector2, Vector3 } from "../../../vendor/three.js";
import { detail, facets, needed, offset, straighten } from "./tessellation.js";

const TAU = Math.PI * 2;
const AXES = { x: 0, y: 1, z: 2 };

/** Шаг, к которому притягиваются вершины: около микрометра и точен в float32. Соседние грани сходятся побитно, и между ними не просвечивает фон. */
const GRID = 2 ** 20;
const snap = (v) => Math.round(v * GRID) / GRID;

/** Собирает геометрию из сетки точек; одинаковые точки сливаются, чтобы нормали были гладкими. */
class Surface {
  constructor() {
    Object.assign(this, { points: [], normals: [], uvs: [], index: [] });
  }
  vertex(p, n, uv) {
    this.points.push(snap(p[0]), snap(p[1]), snap(p[2]));
    this.normals.push(n[0], n[1], n[2]);
    this.uvs.push(uv[0], uv[1]);
    return this.points.length / 3 - 1;
  }
  grid(rows, cols, at, flip = false) {
    const first = this.points.length / 3;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) this.vertex(...at(i / rows, j / cols));
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const a = first + i * (cols + 1) + j;
        const [b, c, d] = [a + 1, a + cols + 1, a + cols + 2];
        // У полюса шара и в середине донца сторона клетки сжимается в точку: такой треугольник ничего не рисует.
        if (!this.same(a, b)) this.index.push(...(flip ? [a, c, b] : [a, b, c]));
        if (!this.same(c, d)) this.index.push(...(flip ? [b, c, d] : [b, d, c]));
      }
    }
  }
  same(a, b) {
    const { points: p } = this;
    return p[a * 3] === p[b * 3] && p[a * 3 + 1] === p[b * 3 + 1] && p[a * 3 + 2] === p[b * 3 + 2];
  }
  /** @param open у поверхности видна изнанка: это не замкнутое тело, а ткань, чаша или абажур */
  build(open = false) {
    const g = new BufferGeometry();
    g.userData.open = open;
    g.setAttribute("position", new Float32BufferAttribute(this.points, 3));
    g.setAttribute("normal", new Float32BufferAttribute(this.normals, 3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uvs, 2));
    g.setIndex(this.index);
    return g;
  }
}

/** Гладкие нормали по совпадающим точкам: нужны формам, для которых нет точной формулы. */
function smoothNormals(g) {
  const p = g.attributes.position;
  const sums = new Map();
  const keys = Array.from({ length: p.count }, (_, i) => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`);
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < g.index.count; i += 3) {
    const ids = [0, 1, 2].map((k) => g.index.getX(i + k));
    [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, ids[k]));
    c.sub(a);
    b.sub(a).cross(c);
    for (const id of ids) {
      const sum = sums.get(keys[id]) ?? new Vector3();
      sums.set(keys[id], sum.add(b));
    }
  }
  const n = g.attributes.normal;
  keys.forEach((key, i) => {
    a.copy(sums.get(key) ?? c.set(0, 1, 0)).normalize();
    n.setXYZ(i, a.x, a.y, a.z);
  });
  return g;
}

/** Шесть граней: ось нормали, знак, оси развёртки. */
const FACES = [["x", 1], ["x", -1], ["y", 1], ["y", -1], ["z", 1], ["z", -1]].map(([axis, sign]) => {
  const n = AXES[axis];
  return { n, sign, a: (n + 1) % 3, b: (n + 2) % 3 };
});

/** Развёртка грани: u идёт вдоль волокон, если они лежат в плоскости грани. */
function faceUv(p, n, grain) {
  const others = [0, 1, 2].filter((k) => k !== n);
  const along = others.includes(grain) ? grain : others[0];
  return [p[along], p[others.find((k) => k !== along)]];
}
const longest = (size) => size.indexOf(Math.max(...size));

/** Брусок с узкой фаской: шесть граней, полоски по рёбрам и уголки. Нормали плавно идут от грани к грани, поэтому ребро блестит как скруглённое. */
function bevelled(size, radius, grain) {
  const s = new Surface();
  const half = size.map((v) => v / 2);
  // Точка грани n у угла sign: грань доходит до начала фаски.
  const put = (n, sign, map = n) => {
    const p = sign.map((v, k) => v * (k === n ? half[k] : half[k] - radius));
    return s.vertex(p, sign.map((v, k) => (k === n ? v : 0)), faceUv(p, map, grain));
  };
  const face = (ids, out) => {
    const [a, b, c] = ids.map((i) => s.points.slice(i * 3, i * 3 + 3));
    const [u, v] = [b.map((q, k) => q - a[k]), c.map((q, k) => q - a[k])];
    const turn = (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2];
    const ring = turn > 0 ? ids : ids.toReversed();
    for (let i = 2; i < ring.length; i++) s.index.push(ring[0], ring[i - 1], ring[i]);
  };
  const corner = (axes, signs) => axes.reduce((all, k, i) => ((all[k] = signs[i]), all), [0, 0, 0]);
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const { n, sign, a, b } of FACES) {
    face(ring.map(([i, j]) => put(n, corner([n, a, b], [sign, i, j]))), corner([n], [sign]));
  }
  for (const n of [0, 1, 2]) {
    const [a, b] = [(n + 1) % 3, (n + 2) % 3];
    // Полоска вдоль оси n между гранями a и b; развёртка продолжает грань a.
    for (const [i, j] of ring) {
      const at = (k) => corner([n, a, b], [k, i, j]);
      face([put(a, at(-1)), put(a, at(1)), put(b, at(1), a), put(b, at(-1), a)], corner([a, b], [i, j]));
    }
  }
  for (const x of [-1, 1]) for (const [y, z] of ring) face([0, 1, 2].map((n) => put(n, [x, y, z], 0)), [x, y, z]);
  return s.build();
}

/** Брусок с фаской радиуса r: середина грани остаётся плоской, дополнительные точки только на скруглениях. */
export function roundedBox(w, h, d, r = 0.003, { steps: wanted = 2, grain } = {}) {
  const size = [w, h, d];
  const limit = Math.min(r, w / 2, h / 2, d / 2);
  const radius = limit < detail().sharp ? 0 : limit;
  const g = grain === undefined ? longest(size) : AXES[grain];
  if (radius && radius <= detail().fine) return bevelled(size, radius, g);
  const steps = radius ? wanted : 0;
  const s = new Surface();
  const line = (length) => {
    if (!steps) return [[-length / 2, 0], [length / 2, 0]];
    const inner = length / 2 - radius;
    const arc = Array.from({ length: steps + 1 }, (_, i) => (i * Math.PI) / 4 / steps);
    return [...arc.toReversed().map((t) => [-inner, -t]), ...arc.map((t) => [inner, t])];
  };
  for (const { n, sign, a, b } of FACES) {
    const [la, lb] = [line(size[a]), line(size[b])];
    s.grid(la.length - 1, lb.length - 1, (i, j) => {
      const [ca, ta] = la[Math.round(i * (la.length - 1))];
      const [cb, tb] = lb[Math.round(j * (lb.length - 1))];
      const normal = [0, 0, 0];
      normal[a] = Math.tan(ta);
      normal[b] = Math.tan(tb);
      normal[n] = sign;
      const k = 1 / Math.hypot(...normal);
      const p = [0, 0, 0];
      p[n] = sign * (size[n] / 2 - radius);
      p[a] = ca;
      p[b] = cb;
      const unit = normal.map((v) => v * k);
      const at = p.map((v, q) => v + unit[q] * radius);
      return [at, unit, faceUv(at, n, g)];
    }, sign > 0);
  }
  return s.build();
}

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

/** Тело вращения. points — точки [радиус, высота] снизу вверх; smooth — на сколько частей сгладить каждое звено. */
export function lathe(points, { sides: wanted = 40, sx = 1, sz = 1, smooth = 0 } = {}) {
  const sides = facets(Math.max(...points.map((p) => p[0])) * Math.max(sx, sz), wanted);
  // Сглаженная линия не опускается ниже первой точки: иначе дно вазы уходило бы под стол.
  const floor = Math.min(...points.map((p) => p[1]));
  const profile = smooth ? straighten(curve(points, smooth).map(([r, y]) => [r, Math.max(floor, y)])) : points;
  const s = new Surface();
  let run = 0;
  for (let i = 1; i < profile.length; i++) {
    const [r0, y0] = profile[i - 1];
    const [r1, y1] = profile[i];
    const length = Math.hypot(r1 - r0, y1 - y0);
    if (length < 1e-6) continue;
    const slope = [(y1 - y0) / length, (r0 - r1) / length];
    // Соседние звенья под малым углом сглаживаются: профиль ножки выглядит точёным, а кромка — острой.
    const blend = (k) => {
      const [a, b, c] = [profile[k - 1], profile[k], profile[k + 1]];
      if (!a || !c) return slope;
      const [n1, n2] = [[a, b], [b, c]].map(([p, q]) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        return [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
      });
      const dot = n1[0] * n2[0] + n1[1] * n2[1];
      if (dot < 0.72) return slope;
      const l = Math.hypot(n1[0] + n2[0], n1[1] + n2[1]);
      return [(n1[0] + n2[0]) / l, (n1[1] + n2[1]) / l];
    };
    const [low, high] = [blend(i - 1), blend(i)];
    const width = Math.max(r0, r1, 0.004);
    // Плоские участки — донца и крышки — получают прямую развёртку, иначе рисунок сходится лучами в центре.
    const flat = Math.abs(r1 - r0) > Math.abs(y1 - y0) * 1.6;
    s.grid(1, sides, (t, u) => {
      const angle = u * TAU;
      const [c, z] = [Math.cos(angle), Math.sin(angle)];
      const r = t ? r1 : r0;
      const n = t ? high : low;
      const l = Math.hypot((n[0] * c) / sx, n[1], (n[0] * z) / sz) || 1;
      return [[r * c * sx, t ? y1 : y0, r * z * sz], [(n[0] * c) / sx / l, n[1] / l, (n[0] * z) / sz / l], flat ? [r * c * sx, r * z * sz] : [run + t * length, angle * width]];
    }, true);
    run += length;
  }
  const [head, tail] = [points[0], points.at(-1)];
  return s.build(Math.max(head[0], tail[0]) > 1e-5 && Math.hypot(head[0] - tail[0], head[1] - tail[1]) > 1e-5);
}
export const cylinder = (r, h, { top = r, bevel = 0.002, sides = 40, ...rest } = {}) => {
  const b = Math.min(bevel, h / 2, Math.max(r, top) * 0.9);
  // На узкой фаске средняя точка не видна: блик создают нормали.
  const [low, high] = b <= detail().fine ? [[], []] : [[[r - b * 0.29, b * 0.29]], [[top - b * 0.29, h - b * 0.29]]];
  return lathe([[0, 0], [Math.max(0, r - b), 0], ...low, [r, b], [top, h - b], ...high, [Math.max(0, top - b), h], [0, h]], { sides, ...rest });
};
export function sphere(rx, ry = rx, rz = rx, { from = 0, to = 1, sides: around = 40, rows: high = 24 } = {}) {
  const sides = facets(Math.max(rx, ry, rz), around);
  const rows = Math.min(high, Math.max(4, Math.ceil(sides * 0.6)));
  const s = new Surface();
  s.grid(rows, sides, (t, u) => {
    const polar = Math.PI * (1 - (from + (to - from) * t));
    const angle = u * TAU;
    const n = [Math.sin(polar) * Math.cos(angle), Math.cos(polar), Math.sin(polar) * Math.sin(angle)];
    const e = [n[0] / rx, n[1] / ry, n[2] / rz];
    const l = Math.hypot(...e);
    return [[n[0] * rx, n[1] * ry, n[2] * rz], e.map((v) => v / l), [polar * ry, angle * rx]];
  }, true);
  return s.build(from > 0 || to < 1);
}

/** Кривая Катмулла — Рома через заданные точки. */
export function curve(points, steps = 10, closed = false) {
  const n = points.length;
  const at = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  const out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push(p1.map((_, q) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t ** 3)));
    }
  }
  if (!closed) out.push(points.at(-1));
  return out;
}
/** Труба вдоль ломаной. radius — число или функция доли длины; flat — сплющивание сечения. */
export function tube(path, radius, { sides: wanted = 14, closed = false, flat = 1, caps = true } = {}) {
  // Точки прямых участков нужны, только если толщина меняется по длине.
  const points = (typeof radius === "function" || closed ? path : straighten(path)).map((p) => new Vector3(...p));
  const n = points.length;
  const size = typeof radius === "function" ? radius : () => radius;
  const sides = typeof radius === "function" ? wanted : facets(radius, wanted);
  const tangents = points.map((p, i) => {
    const before = closed ? points[(i - 1 + n) % n] : points[Math.max(0, i - 1)];
    const after = closed ? points[(i + 1) % n] : points[Math.min(n - 1, i + 1)];
    return after.clone().sub(before).normalize();
  });
  const up = Math.abs(tangents[0].y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  let normal = up.sub(tangents[0].clone().multiplyScalar(up.dot(tangents[0]))).normalize();
  const rings = points.map((p, i) => {
    normal = normal.clone().sub(tangents[i].clone().multiplyScalar(normal.dot(tangents[i]))).normalize();
    return { p, normal, side: tangents[i].clone().cross(normal) };
  });
  const s = new Surface();
  let run = 0;
  const lengths = rings.map((ring, i) => (run += i ? ring.p.distanceTo(rings[i - 1].p) : 0));
  if (closed) lengths.push(run + rings[0].p.distanceTo(rings.at(-1).p));
  const total = closed ? n : n - 1;
  const point = (t, u) => {
    const i = Math.round(t * total);
    const ring = rings[i % n];
    const angle = u * TAU;
    const [c, z] = [Math.cos(angle), Math.sin(angle)];
    const r = size(i / total);
    const dir = ring.normal.clone().multiplyScalar(c).add(ring.side.clone().multiplyScalar(z));
    const at = ring.p.clone().add(ring.normal.clone().multiplyScalar(c * r * flat)).add(ring.side.clone().multiplyScalar(z * r));
    return [at.toArray(), dir.toArray(), [lengths[i], angle * r]];
  };
  s.grid(total, sides, point);
  if (caps && !closed) {
    for (const end of [0, 1]) {
      const n0 = tangents[end ? n - 1 : 0].clone().multiplyScalar(end ? 1 : -1).toArray();
      const middle = points[end ? n - 1 : 0].toArray();
      const centre = s.vertex(middle, n0, [0, 0]);
      const first = s.points.length / 3;
      for (let k = 0; k <= sides; k++) s.vertex(point(end, k / sides)[0], n0, [0, 0]);
      for (let k = 0; k < sides; k++) s.index.push(...(end ? [centre, first + k, first + k + 1] : [centre, first + k + 1, first + k]));
    }
  }
  return s.build(!caps && !closed);
}
/** Скруглённая ломаная: прямые участки с дугами в углах — так гнут металлическую трубу. */
export function bentPath(points, r = 0.04, steps = 7) {
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]].map((p) => new Vector3(...p));
    const [u, v] = [a.sub(b), c.sub(b)];
    const k = Math.min(r, u.length() * 0.49, v.length() * 0.49);
    const [p, q] = [b.clone().add(u.normalize().multiplyScalar(k)), b.clone().add(v.normalize().multiplyScalar(k))];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      out.push(p.clone().multiplyScalar((1 - t) ** 2).add(b.clone().multiplyScalar(2 * t * (1 - t))).add(q.clone().multiplyScalar(t * t)).toArray());
    }
  }
  return [...out, points.at(-1)];
}

/** Плита произвольного контура без самопересечений (план x, z) со скруглённой кромкой. */
export function slab(contour, h, { r = 0.003, steps: wanted = 3 } = {}) {
  const outline = contour.length > 8 ? straighten(contour) : contour;
  const steps = r <= detail().fine ? 1 : wanted;
  const n = outline.length;
  const area = outline.reduce((sum, [x, z], i) => sum + x * outline[(i + 1) % n][1] - outline[(i + 1) % n][0] * z, 0);
  const ring = area > 0 ? outline : outline.toReversed();
  const normals = ring.map((_, i) => {
    const [a, b, c] = [ring[(i - 1 + n) % n], ring[i], ring[(i + 1) % n]];
    const [n1, n2] = [[b[1] - a[1], a[0] - b[0]], [c[1] - b[1], b[0] - c[0]]].map((v) => {
      const l = Math.hypot(...v) || 1;
      return [v[0] / l, v[1] / l];
    });
    const l = Math.hypot(n1[0] + n2[0], n1[1] + n2[1]) || 1;
    return [(n1[0] + n2[0]) / l, (n1[1] + n2[1]) / l];
  });
  const edge = Math.min(r, h / 2);
  const levels = [];
  for (let i = 0; i <= steps; i++) levels.push([edge * (1 - Math.sin((i / steps) * Math.PI / 2)), edge * (1 - Math.cos((i / steps) * Math.PI / 2)), -Math.cos((i / steps) * Math.PI / 2)]);
  for (let i = 0; i <= steps; i++) levels.push([edge * (1 - Math.cos((i / steps) * Math.PI / 2)), h - edge + edge * Math.sin((i / steps) * Math.PI / 2), Math.sin((i / steps) * Math.PI / 2)]);
  const s = new Surface();
  const lengths = [0];
  for (let i = 1; i <= n; i++) lengths.push(lengths[i - 1] + Math.hypot(ring[i % n][0] - ring[i - 1][0], ring[i % n][1] - ring[i - 1][1]));
  s.grid(levels.length - 1, n, (t, u) => {
    const [inset, y, tilt] = levels[Math.round(t * (levels.length - 1))];
    const i = Math.round(u * n) % n;
    const flat = Math.sqrt(Math.max(0, 1 - tilt * tilt));
    return [[ring[i][0] - normals[i][0] * inset, y, ring[i][1] - normals[i][1] * inset], [normals[i][0] * flat, tilt, normals[i][1] * flat], [lengths[Math.round(u * n)], y]];
  }, true);
  // Веер из середины давал у скруглённых углов иглы во всю длину крышки, и на них рвался рельеф материала.
  // Делится внешний контур: у сдвинутого под кромку углы могут перекрутиться.
  const faces = ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), []).map(([i, j, k]) => {
    const turn = (ring[j][0] - ring[i][0]) * (ring[k][1] - ring[i][1]) - (ring[k][0] - ring[i][0]) * (ring[j][1] - ring[i][1]);
    return turn > 0 ? [i, j, k] : [i, k, j];
  });
  for (const top of [0, 1]) {
    const normal = [0, top ? 1 : -1, 0];
    const first = s.points.length / 3;
    ring.forEach(([x, z], i) => {
      const p = [x - normals[i][0] * edge, z - normals[i][1] * edge];
      s.vertex([p[0], top ? h : 0, p[1]], normal, p);
    });
    for (const [i, j, k] of faces) s.index.push(first + i, ...(top ? [first + k, first + j] : [first + j, first + k]));
  }
  return s.build();
}
export const ellipse = (rx, rz = rx, sides = 72, power = 2) => Array.from({ length: sides }, (_, i) => {
  const a = (i / sides) * TAU;
  const f = (v) => Math.sign(v) * Math.abs(v) ** (2 / power);
  return [rx * f(Math.cos(a)), rz * f(Math.sin(a))];
});
export function roundedRect(w, d, r, steps = 10) {
  const k = Math.min(r, w / 2, d / 2);
  return [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([x, z, q]) => Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((q + i / steps) * Math.PI) / 2;
    return [x * (w / 2 - k) + k * Math.cos(a), z * (d / 2 - k) + k * Math.sin(a)];
  }));
}
/** Прямоугольник w × d лицом вниз, без изнанки. */
export function panel(w, d) {
  const s = new Surface();
  s.grid(1, 1, (u, v) => [[(v - 0.5) * w, 0, (u - 0.5) * d], [0, -1, 0], [v * w, u * d]]);
  return s.build();
}
/** Произвольная гладкая поверхность: f(u, v) → точка. Изнанку добавляет merge. */
export function sheet(f, rows = 24, cols = 24, scale = [1, 1]) {
  const s = new Surface();
  const net = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols + 1 }, (_, j) => f(i / rows, j / cols)));
  // Ряд или столбец сетки уходит целиком, если вся его ткань и так лежит на прямых между соседними.
  const down = needed(rows + 1, (i, a, b) => Math.max(...net[i].map((p, j) => offset(p, net[a][j], net[b][j], (i - a) / (b - a)))));
  const over = needed(cols + 1, (j, a, b) => Math.max(...down.map((i) => offset(net[i][j], net[i][a], net[i][b], (j - a) / (b - a)))));
  s.grid(down.length - 1, over.length - 1, (u, v) => {
    const [i, j] = [down[Math.round(u * (down.length - 1))], over[Math.round(v * (over.length - 1))]];
    return [net[i][j], [0, 1, 0], [(i / rows) * scale[0], (j / cols) * scale[1]]];
  });
  return smoothNormals(s.build(true));
}

/** Толщина открытой поверхности, м: изнанка лежит глубже лица и не выглядывает на его рёбрах. */
const PLY = 0.0006;
/** Изнанка открытой поверхности: те же точки с обратными нормалями и обходом. */
function lining({ geometry, matrix, shift }) {
  const back = geometry.clone();
  const { position, normal } = back.attributes;
  normal.array.forEach((v, i, list) => {
    position.array[i] -= v * PLY;
    list[i] = -v;
  });
  const { array } = back.index;
  for (let i = 0; i < array.length; i += 3) [array[i + 1], array[i + 2]] = [array[i + 2], array[i + 1]];
  return { geometry: back, matrix, shift };
}
/**
 * Все детали приводятся к одному набору данных и сливаются: один материал — один вызов отрисовки.
 * Материалы односторонние: у двусторонних грани, отвёрнутые от взгляда, прорывались на рёбрах тёмным пунктиром.
 * @param lined добавить открытым поверхностям изнанку; прозрачные видны с обеих сторон и без неё
 */
export function merge(list, lined = true) {
  const parts = lined ? list.flatMap((part) => (part.geometry.userData.open ? [part, lining(part)] : [part])) : list;
  const count = parts.reduce((sum, { geometry }) => sum + geometry.attributes.position.count, 0);
  const total = parts.reduce((sum, { geometry }) => sum + geometry.index.count, 0);
  const [position, normal, uv] = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 2)];
  const index = count > 65535 ? new Uint32Array(total) : new Uint16Array(total);
  const v = new Vector3();
  const turn = new Matrix4();
  let [base, at] = [0, 0];
  for (const { geometry, matrix, shift } of parts) {
    const { position: p, normal: n, uv: t } = geometry.attributes;
    turn.copy(matrix).setPosition(0, 0, 0);
    const mirrored = matrix.determinant() < 0;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix);
      position.set([snap(v.x), snap(v.y), snap(v.z)], (base + i) * 3);
      v.fromBufferAttribute(n, i).applyMatrix4(turn).normalize().toArray(normal, (base + i) * 3);
      uv[(base + i) * 2] = t.getX(i) + shift[0];
      uv[(base + i) * 2 + 1] = t.getY(i) + shift[1];
    }
    for (let i = 0; i < geometry.index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => base + geometry.index.getX(i + k));
      index.set(mirrored ? [a, c, b] : [a, b, c], at + i);
    }
    base += p.count;
    at += geometry.index.count;
    geometry.dispose();
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}
