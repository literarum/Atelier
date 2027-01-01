/** Касание вдоль оси: насколько сдвинуть детали, чтобы они легли на уже построенный предмет. */
/** Сколько вершин накладки проверяется: её форма простая, и этого хватает. */
const PROBES = 90;
/** Насколько накладка заходит в предмет, чтобы между ними не оставалось просвета, м. */
const BITE = 0.0012;

const place = (array, i, m) => [0, 1, 2].map((a) => m[a] * array[i] + m[4 + a] * array[i + 1] + m[8 + a] * array[i + 2] + m[12 + a]);
/** Вершины детали в координатах предмета. */
function* points({ geometry, matrix }, step = 1) {
  const { array } = geometry.attributes.position;
  for (let i = 0; i < array.length; i += 3 * step) yield place(array, i, matrix.elements);
}
/** Треугольники деталей, попадающие в столбик box вдоль оси. */
function* triangles(list, [u, v], box) {
  for (const { geometry, matrix } of list) {
    const all = [...points({ geometry, matrix })];
    const index = geometry.index?.array;
    for (let i = 0, n = index?.length ?? all.length; i < n; i += 3) {
      const face = [0, 1, 2].map((q) => all[index ? index[i + q] : i + q]);
      const out = (axis, low, high) => Math.max(...face.map((p) => p[axis])) < low || Math.min(...face.map((p) => p[axis])) > high;
      if (!out(u, box[0], box[2]) && !out(v, box[1], box[3])) yield face;
    }
  }
}
/** Высота треугольника над точкой (x, y) плоскости u–v либо null. */
function heightAt([a, b, c], [u, v], axis, x, y) {
  const area = (b[u] - a[u]) * (c[v] - a[v]) - (c[u] - a[u]) * (b[v] - a[v]);
  if (Math.abs(area) < 1e-12) return null;
  const s = ((x - a[u]) * (c[v] - a[v]) - (c[u] - a[u]) * (y - a[v])) / area;
  const t = ((b[u] - a[u]) * (y - a[v]) - (x - a[u]) * (b[v] - a[v])) / area;
  return s < 0 || t < 0 || s + t > 1 ? null : a[axis] + s * (b[axis] - a[axis]) + t * (c[axis] - a[axis]);
}
/**
 * Путь деталей fresh вдоль оси axis в сторону sign до первого касания предмета body; отрицательный — назад. null — касаться нечего.
 * Отсчёт идёт снаружи: деталь, утопленная в предмет, выходит на поверхность.
 */
export function gapAlong(fresh, body, axis, sign, reach) {
  const sides = [0, 1, 2].filter((a) => a !== axis);
  const total = fresh.reduce((n, { geometry }) => n + geometry.attributes.position.count, 0);
  // Впереди только ближняя к предмету сторона накладки, поэтому у каждой клетки сетки остаётся одна точка.
  const probes = new Map();
  for (const part of fresh) for (const p of points(part, Math.max(1, Math.floor(total / 4000)))) {
    const key = sides.map((a) => Math.round(p[a] / 0.003)).join();
    const known = probes.get(key);
    if (!known || p[axis] * sign > known[axis] * sign) probes.set(key, p);
  }
  const all = [...probes.values()];
  const some = all.filter((_, i) => i % Math.ceil(all.length / PROBES) === 0);
  const box = [0, 1].flatMap((end) => sides.map((a) => (end ? Math.max : Math.min)(...some.map((p) => p[a]))));
  let way = Infinity;
  const meet = (p, at) => {
    const own = (at - p[axis]) * sign;
    if (own >= -reach && own <= reach) way = Math.min(way, own);
  };
  for (const face of triangles(body, sides, box)) for (const p of some) {
    const at = heightAt(face, sides, axis, p[sides[0]], p[sides[1]]);
    if (at !== null) meet(p, at);
  }
  // И наоборот: выступ предмета, который приходится на середину большой гладкой накладки.
  const own = [...triangles(fresh, sides, box)];
  for (const part of own.length < 3000 ? body : []) for (const p of points(part)) {
    if (sides.some((a, i) => p[a] < box[i] || p[a] > box[i + 2])) continue;
    for (const face of own) {
      const at = heightAt(face, sides, axis, p[sides[0]], p[sides[1]]);
      if (at === null) continue;
      const gap = (p[axis] - at) * sign;
      if (gap >= -reach && gap <= reach) way = Math.min(way, gap);
    }
  }
  if (axis === 1 && sign < 0) for (const p of some) meet(p, 0);
  return way === Infinity ? null : way + BITE;
}
