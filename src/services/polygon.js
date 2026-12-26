/** Многоугольники: массив вершин [x, y] в метрах, порядок обхода любой. */
const EPS = 1e-9;

export const signedArea = (points) =>
  points.reduce((total, a, i) => {
    const b = points[(i + 1) % points.length];
    return total + a[0] * b[1] - a[1] * b[0];
  }, 0) / 2;

export const perimeter = (points) =>
  points.reduce((total, a, i) => {
    const b = points[(i + 1) % points.length];
    return total + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }, 0);

export function boxOf(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, d: Math.max(...ys) - y };
}

/** Рёбра [начало, конец] по порядку вершин. */
export const edgesOf = (points) => points.map((p, i) => [p, points[(i + 1) % points.length]]);

export function distanceToSegment(x, y, [[x1, y1], [x2, y2]]) {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const t = Math.min(1, Math.max(0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - x1 - t * dx, y - y1 - t * dy);
}

/** Точка внутри или на границе. */
export function pointInside(points, x, y) {
  let inside = false;
  for (const edge of edgesOf(points)) {
    if (distanceToSegment(x, y, edge) < 1e-6) return true;
    const [[x1, y1], [x2, y2]] = edge;
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** Контур без самопересечений и вырожденных рёбер. */
export function isSimple(points) {
  const edges = edgesOf(points);
  if (edges.some(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.01)) return false;
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      const adjacent = j === i + 1 || (i === 0 && j === edges.length - 1);
      const [a, b] = edges[i];
      const [c, d] = edges[j];
      if (adjacent) {
        // Соседние рёбра не должны накладываться друг на друга «шипом».
        const [tip, p, q] = j === i + 1 ? [b, a, d] : [a, b, c];
        const dot = (p[0] - tip[0]) * (q[0] - tip[0]) + (p[1] - tip[1]) * (q[1] - tip[1]);
        if (Math.abs(cross(tip, p, q)) < 1e-6 && dot > 0) return false;
      } else if (cross(a, b, c) * cross(a, b, d) <= EPS && cross(c, d, a) * cross(c, d, b) <= EPS &&
        Math.max(a[0], b[0]) >= Math.min(c[0], d[0]) - EPS && Math.max(c[0], d[0]) >= Math.min(a[0], b[0]) - EPS &&
        Math.max(a[1], b[1]) >= Math.min(c[1], d[1]) - EPS && Math.max(c[1], d[1]) >= Math.min(a[1], b[1]) - EPS) return false;
    }
  }
  return true;
}

/** Разбиение на треугольники отсечением «ушей». */
export function triangulate(points) {
  const rest = signedArea(points) < 0 ? [...points].reverse() : [...points];
  const triangles = [];
  while (rest.length > 3) {
    const ear = rest.findIndex((b, i) => {
      const a = rest.at(i - 1);
      const c = rest[(i + 1) % rest.length];
      if (cross(a, b, c) <= EPS) return false;
      return !rest.some((p) => p !== a && p !== b && p !== c && cross(a, b, p) >= -EPS && cross(b, c, p) >= -EPS && cross(c, a, p) >= -EPS);
    });
    // Вершина на прямой не образует уха: её можно убрать без потери площади.
    const index = ear >= 0 ? ear : Math.max(0, rest.findIndex((b, i) => Math.abs(cross(rest.at(i - 1), b, rest[(i + 1) % rest.length])) <= EPS));
    if (ear >= 0) triangles.push([rest.at(index - 1), rest[index], rest[(index + 1) % rest.length]]);
    rest.splice(index, 1);
  }
  triangles.push(rest);
  return triangles;
}

/** Делит многоугольник прямой a→b. @returns {[слева и на прямой, справа]} для обхода с положительной площадью */
function split(polygon, a, b) {
  const [inside, outside] = [[], []];
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length];
    const [dp, dq] = [cross(a, b, p), cross(a, b, q)];
    if (dp >= 0) inside.push(p);
    if (dp <= 0) outside.push(p);
    if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) {
      const t = dp / (dp - dq);
      const cut = [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
      inside.push(cut);
      outside.push(cut);
    }
  });
  return [inside, outside];
}
const positive = (polygon) => (signedArea(polygon) < 0 ? [...polygon].reverse() : polygon);
/** Стороны выпуклого контура; точки-двойники после отсечения не задают прямую и пропускаются. */
const cutLines = (convex) => edgesOf(positive(convex)).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-7);
const solid = (polygon) => polygon.length > 2 && Math.abs(signedArea(polygon)) > EPS;

/** Часть любого многоугольника внутри выпуклого. */
export function clipConvex(subject, convex) {
  let result = subject;
  for (const [a, b] of cutLines(convex)) result = split(result, a, b)[0];
  return result;
}
/** Выпуклый минус выпуклый — набор выпуклых кусков. */
function subtractConvex(subject, convex) {
  const pieces = [];
  let rest = subject;
  for (const [a, b] of cutLines(convex)) {
    const [inside, outside] = split(rest, a, b);
    if (solid(outside)) pieces.push(outside);
    if (!solid(inside)) return pieces;
    rest = inside;
  }
  return pieces;
}
/** Площадь объединения выпуклых многоугольников. */
export function unionArea(shapes) {
  const polygons = shapes.filter(solid);
  return polygons.reduce((total, polygon, i) => {
    let pieces = [polygon];
    for (const earlier of polygons.slice(0, i)) pieces = pieces.flatMap((piece) => subtractConvex(piece, earlier));
    return total + pieces.reduce((sum, piece) => sum + Math.abs(signedArea(piece)), 0);
  }, 0);
}
export const overlapArea = (a, b) => {
  const parts = triangulate(b);
  return triangulate(a).reduce((total, t) => total + parts.reduce((sum, u) => sum + Math.abs(signedArea(clipConvex(t, u))), 0), 0);
};

/** Сдвигает каждое ребро наружу на своё расстояние; вершины — пересечения сдвинутых прямых. */
export function offsetEdges(points, distances) {
  const orient = signedArea(points) < 0 ? -1 : 1;
  const lines = edgesOf(points).map(([a, b], i) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    const k = distances[i] * orient;
    return { p: [a[0] + uy * k, a[1] - ux * k], u: [ux, uy] };
  });
  return lines.map((line, i) => {
    const previous = lines.at(i - 1);
    const det = previous.u[0] * line.u[1] - previous.u[1] * line.u[0];
    if (Math.abs(det) < 1e-6) return line.p;
    const t = ((line.p[0] - previous.p[0]) * line.u[1] - (line.p[1] - previous.p[1]) * line.u[0]) / det;
    return [previous.p[0] + previous.u[0] * t, previous.p[1] + previous.u[1] * t];
  });
}
