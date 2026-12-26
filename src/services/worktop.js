/** Столешница произвольной формы: контур со скруглениями и дугами, вырезы, проверка, раскрой и расчёт. */
import { finite, isHexColor, round, sum } from "../core/utils.js";
import { SURFACE_MAP } from "../data/surfaces.js";
import { CUT_MAP, EDGE_PROFILES, SHEETS, SIDE_KINDS, WORKTOP_BASE, WORKTOP_LIMITS as L, WORKTOP_SHAPE_MAP, newCut, newPoint } from "../data/worktop-options.js";
import { boxOf, distanceToSegment, edgesOf, isSimple, perimeter, pointInside, signedArea, triangulate } from "./polygon.js";

const known = (options, value) => options.some(([key]) => key === value);
const within = (v, min, max) => finite(v) && v >= min && v <= max;
const near = (v) => within(v, -L.reach, L.reach);
/** Дуга делится так, чтобы ломаная отходила от неё не больше чем на 0,3 мм, а грани не были заметны и на малых радиусах. */
const arcSteps = (angle, r) => Math.max(3, Math.min(160, Math.ceil(Math.abs(angle) / Math.min(0.13, 2 * Math.acos(Math.max(0, 1 - 0.0003 / r))))));
/** Вершины без повторов: дуги могут прийти в одну точку. */
const EPS = 1e-6;

/** Дуга от a до b с прогибом bulge: положительный — наружу контура, обходимого по часовой стрелке на экране. */
function arc(a, b, bulge) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const chord = Math.hypot(dx, dy);
  const s = Math.max(-chord / 2, Math.min(chord / 2, bulge));
  if (Math.abs(s) < 0.001 || chord < EPS) return [a];
  const r = (chord * chord) / (8 * Math.abs(s)) + Math.abs(s) / 2;
  const [nx, ny] = [dy / chord, -dx / chord];
  const k = Math.sign(s) * (Math.abs(s) - r);
  const [cx, cy] = [(a[0] + b[0]) / 2 + nx * k, (a[1] + b[1]) / 2 + ny * k];
  const from = Math.atan2(a[1] - cy, a[0] - cx);
  const sweep = Math.sign(s) * 2 * Math.asin(Math.min(1, chord / 2 / r));
  const n = arcSteps(sweep, r);
  return Array.from({ length: n }, (_, i) => [cx + r * Math.cos(from + (sweep * i) / n), cy + r * Math.sin(from + (sweep * i) / n)]);
}

/** Точки скругления угла b между прямыми сторонами. */
function fillet(a, b, c, r) {
  const [u, v] = [a, c].map((q) => {
    const l = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1;
    return [(q[0] - b[0]) / l, (q[1] - b[1]) / l, l];
  });
  const angle = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
  const room = Math.min(u[2], v[2]) / 2;
  if (r < 0.0005 || angle > Math.PI - 0.02 || angle < 0.02) return [b];
  const cutLength = Math.min(room, r / Math.tan(angle / 2));
  const radius = cutLength * Math.tan(angle / 2);
  const [p, q] = [u, v].map((d) => [b[0] + d[0] * cutLength, b[1] + d[1] * cutLength]);
  const m = Math.hypot(u[0] + v[0], u[1] + v[1]) || 1;
  const away = radius / Math.sin(angle / 2);
  const [cx, cy] = [b[0] + ((u[0] + v[0]) / m) * away, b[1] + ((u[1] + v[1]) / m) * away];
  const from = Math.atan2(p[1] - cy, p[0] - cx);
  let sweep = Math.atan2(q[1] - cy, q[0] - cx) - from;
  while (sweep > Math.PI) sweep -= 2 * Math.PI;
  while (sweep < -Math.PI) sweep += 2 * Math.PI;
  const n = arcSteps(sweep, radius);
  return Array.from({ length: n + 1 }, (_, i) => [cx + radius * Math.cos(from + (sweep * i) / n), cy + radius * Math.sin(from + (sweep * i) / n)]);
}

/** Контур в виде ломаной. @returns {{ring: number[][], sides: number[]}} sides[i] — номер стороны для звена i → i + 1 */
export function contour(points) {
  // Обход приводится к одному направлению, чтобы «наружу» всегда значило одно и то же.
  const flip = signedArea(points.map((q) => [q.x, q.y])) < 0;
  const n = points.length;
  const ring = [];
  const sides = [];
  const put = (list, side) => {
    for (const q of list) {
      const last = ring.at(-1);
      if (last && Math.hypot(last[0] - q[0], last[1] - q[1]) < EPS) sides[sides.length - 1] = side;
      else {
        ring.push(q);
        sides.push(side);
      }
    }
  };
  points.forEach((q, i) => {
    const [before, next] = [points[(i - 1 + n) % n], points[(i + 1) % n]];
    const here = [q.x, q.y];
    const straight = Math.abs(before.bulge ?? 0) < 0.001 && Math.abs(q.bulge ?? 0) < 0.001;
    if (straight) put(fillet([before.x, before.y], here, [next.x, next.y], q.r ?? 0), i);
    else put(arc(here, [next.x, next.y], (flip ? -1 : 1) * (q.bulge ?? 0)), i);
  });
  const [first, last] = [ring[0], ring.at(-1)];
  if (ring.length > 3 && Math.hypot(first[0] - last[0], first[1] - last[1]) < EPS) {
    ring.pop();
    sides.pop();
  }
  if (signedArea(ring) >= 0) return { ring, sides };
  const back = ring.toReversed();
  return { ring: back, sides: back.map((_, i) => sides[(ring.length - 2 - i + ring.length) % ring.length]) };
}

/** Контур выреза в координатах столешницы. */
export function cutRing(c) {
  const { shape } = CUT_MAP.get(c.kind);
  const angle = ((c.angle ?? 0) * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const place = ([x, y]) => [c.x + x * cos - y * sin, c.y + x * sin + y * cos];
  if (shape === "oval") {
    const n = Math.max(24, Math.min(96, Math.round((c.w + c.d) * 90)));
    return Array.from({ length: n }, (_, i) => place([(c.w / 2) * Math.cos((i / n) * 2 * Math.PI), (c.d / 2) * Math.sin((i / n) * 2 * Math.PI)]));
  }
  const corners = shape === "free" && c.points ? c.points.map(([x, y]) => newPoint(x, y, c.r)) : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => newPoint((x * c.w) / 2, (y * c.d) / 2, c.r));
  return contour(corners).ring.map(place);
}
export const worktopBox = (spec) => boxOf(contour(spec.points).ring);

// --- проверка -------------------------------------------------------------

export function worktopValid(s) {
  if (!s || typeof s !== "object" || !Array.isArray(s.points) || s.points.length < 2 || s.points.length > L.points || !Array.isArray(s.cuts) || s.cuts.length > L.cuts) return false;
  if (!within(s.t, L.thin, L.thick) || !known(EDGE_PROFILES, s.edge) || !within(s.grain, -360, 360) || !within(s.skirt, 0, L.skirt) || !within(s.splash, 0, L.splash)) return false;
  const point = (q) => q && near(q.x) && near(q.y) && within(q.r, 0, 3) && within(q.bulge, -4, 4) && known(SIDE_KINDS, q.side);
  if (!s.points.every(point)) return false;
  if (s.points.length === 2 && s.points.some((q) => Math.abs(q.bulge) < 0.02)) return false;
  const cut = (c) => c && CUT_MAP.has(c.kind) && near(c.x) && near(c.y) && within(c.w, 0.01, 4) && within(c.d, 0.01, 4) && within(c.r, 0, 1) && within(c.angle, -360, 360) &&
    (c.bare === undefined || typeof c.bare === "boolean") && (c.color === undefined || isHexColor(c.color)) &&
    (c.points === undefined || (Array.isArray(c.points) && c.points.length >= 3 && c.points.length <= L.points && c.points.every((q) => Array.isArray(q) && q.length === 2 && q.every(near)) && isSimple(c.points)));
  if (!s.cuts.every(cut)) return false;
  if (s.fit !== undefined && !(Array.isArray(s.fit) && s.fit.length === 2 && s.fit.every((v) => within(v, 0.02, 15)))) return false;
  const { ring } = contour(s.points);
  return ring.length >= 3 && isSimpleRing(ring);
}
/** Мелкие звенья дуг короче порога isSimple, поэтому контур проверяется по прореженным точкам. */
function isSimpleRing(ring) {
  const thin = ring.filter((q, i) => i === 0 || Math.hypot(q[0] - ring[i - 1][0], q[1] - ring[i - 1][1]) > 0.0101);
  if (thin.length > 3 && Math.hypot(thin[0][0] - thin.at(-1)[0], thin[0][1] - thin.at(-1)[1]) < 0.0101) thin.pop();
  return thin.length >= 3 && Math.abs(signedArea(thin)) > 0.0025 && isSimple(thin);
}

// --- правка ---------------------------------------------------------------

/** Сдвигает контур так, чтобы середина габарита стала началом координат. @returns {[object, number, number]} */
export function centred(spec) {
  const b = worktopBox(spec);
  const [dx, dy] = [b.x + b.w / 2, b.y + b.d / 2];
  if (Math.abs(dx) < 0.0005 && Math.abs(dy) < 0.0005) return [spec, 0, 0];
  const move = (q) => ({ ...q, x: round(q.x - dx, 4), y: round(q.y - dy, 4) });
  return [{ ...spec, points: spec.points.map(move), cuts: spec.cuts.map(move) }, dx, dy];
}
/** Растягивает контур в kx и ky раз от начала координат; вырезы сохраняют размер, меняется только их место. */
function stretched(spec, kx, ky) {
  const move = (q) => ({ ...q, x: round(q.x * kx, 4), y: round(q.y * ky, 4) });
  const bulge = (q, i) => {
    const next = spec.points[(i + 1) % spec.points.length];
    // Прогиб направлен поперёк хорды, поэтому растягивается вместе с перпендикулярной осью.
    const across = Math.abs(next.x - q.x) > Math.abs(next.y - q.y);
    return { ...move(q), bulge: round((q.bulge ?? 0) * (across ? ky : kx), 4) };
  };
  return { ...spec, points: spec.points.map(bulge), cuts: spec.cuts.map(move) };
}
export function scaled(spec, w, d) {
  const b = worktopBox(spec);
  return centred(stretched(spec, w / b.w, d / b.d))[0];
}

const resolved = new WeakMap();
const presets = new Map();
/**
 * Столешница предмета в его нынешних размерах. fit — габариты предмета, для которых контур нарисован:
 * если предмет потом растянули, столешница тянется вместе с ним. @returns {object | null}
 */
export function worktopOf(o, preset) {
  if (!o.worktop) {
    if (!preset) return null;
    const key = `${preset}|${o.w}|${o.d}|${o.h}`;
    if (!presets.has(key)) presets.set(key, { ...scaled(presetWorktop(preset), o.w, o.d), t: Math.min(L.thick, Math.max(L.thin, o.h)) });
    return presets.get(key);
  }
  const { fit, ...spec } = o.worktop;
  if (!fit || (Math.abs(fit[0] - o.w) < 0.0005 && Math.abs(fit[1] - o.d) < 0.0005)) return spec;
  const saved = resolved.get(o.worktop);
  if (saved?.w === o.w && saved.d === o.d) return saved.spec;
  const result = stretched(spec, o.w / fit[0], o.d / fit[1]);
  resolved.set(o.worktop, { w: o.w, d: o.d, spec: result });
  return result;
}
/** Добавляет вершину посередине стороны. */
export function splitSide(spec, index) {
  const [a, b] = [spec.points[index], spec.points[(index + 1) % spec.points.length]];
  const middle = newPoint(round((a.x + b.x) / 2), round((a.y + b.y) / 2), 0, a.side);
  if (Math.abs(a.bulge) > 0.001) {
    const { ring, sides } = contour(spec.points);
    const own = ring.filter((_, i) => sides[i] === index);
    const [x, y] = own[Math.floor(own.length / 2)] ?? [middle.x, middle.y];
    Object.assign(middle, { x: round(x), y: round(y) });
  }
  return { ...spec, points: [...spec.points.slice(0, index), { ...a, bulge: 0 }, middle, ...spec.points.slice(index + 1)] };
}
export const dropPoint = (spec, index) => (spec.points.length > 3 ? { ...spec, points: spec.points.toSpliced(index, 1) } : spec);
/** Длина стороны меняется сдвигом её дальнего конца и всех точек за ним, лежащих на том же уровне. */
export function setSideLength(spec, index, length) {
  const n = spec.points.length;
  const [a, b] = [spec.points[index], spec.points[(index + 1) % n]];
  const now = Math.hypot(b.x - a.x, b.y - a.y);
  if (now < EPS || !(length > 0.01)) return spec;
  const [dx, dy] = [((b.x - a.x) / now) * (length - now), ((b.y - a.y) / now) * (length - now)];
  const ahead = (q) => (q.x - b.x) * (b.x - a.x) + (q.y - b.y) * (b.y - a.y) > -EPS;
  const next = spec.points[(index + 2) % n];
  const moving = new Set([b, ...(n > 3 && ahead(next) ? [next] : [])]);
  return { ...spec, points: spec.points.map((q) => (moving.has(q) ? { ...q, x: round(q.x + dx, 4), y: round(q.y + dy, 4) } : q)) };
}
export const mirrored = (spec) => ({
  ...spec, points: spec.points.map((q, i, all) => ({ ...all[(i + 1) % all.length], side: q.side, bulge: q.bulge })).reverse().map((q) => ({ ...q, x: -q.x })),
  cuts: spec.cuts.map((c) => ({ ...c, x: -c.x, angle: -c.angle, ...(c.points && { points: c.points.map(([x, y]) => [-x, y]).reverse() }) })),
});

// --- готовые столешницы ---------------------------------------------------

export const presetWorktop = (id) => structuredClone(WORKTOP_SHAPE_MAP.get(id) ?? WORKTOP_SHAPE_MAP.get("straight"));
export function rectWorktop(w, d, extra = {}, x = 0) {
  const points = [[-1, -1, "wall"], [1, -1, "open"], [1, 1, "open"], [-1, 1, "open"]].map(([a, b, side]) => newPoint(round(x + (a * w) / 2, 4), round((b * d) / 2, 4), 0, side));
  return { ...WORKTOP_BASE, points, cuts: [], ...extra };
}
/** Столешницы кухни по модулям: высокие шкафы и холодильник делят ряд на части. @returns список от самой длинной */
export function kitchenWorktops(modules, d) {
  const total = sum(modules, (m) => m.w);
  const runs = [];
  let x = -total / 2;
  let run = null;
  for (const m of modules) {
    if (m.kind === "tall" || m.kind === "fridge") run = null;
    else {
      if (!run) runs.push(run = { a: x, b: x, cuts: [] });
      run.b = x + m.w;
      const at = round(x + m.w / 2, 4);
      if (m.kind === "sink") run.cuts.push(newCut("sink", at, 0.02, { w: round(Math.min(m.w - 0.1, 0.5)) }), newCut("tap", at, round(-d / 2 + 0.06)));
      if (m.kind === "hob") run.cuts.push(newCut(m.w < 0.5 ? "hob2" : "hob", at, 0, { w: round(Math.min(m.w - 0.04, 0.56)) }));
    }
    x += m.w;
  }
  return runs.map(({ a, b, cuts }) => rectWorktop(round(b - a, 4), d, { cuts }, (a + b) / 2)).sort((s, t) => worktopBox(t).w - worktopBox(s).w);
}

/** Свободное место для выреза: внутри контура, не ближе 5 см к краю и к другим вырезам. @returns [x, y] ближайшее к желаемому */
export function freeSpot(spec, cut, [wx, wy]) {
  const { ring } = contour(spec.points);
  const box = boxOf(ring);
  const margin = Math.max(cut.w, cut.d) < 0.1 ? 0.025 : 0.05;
  const others = spec.cuts.map((c) => boxOf(cutRing(c)));
  const [hw, hd] = [cut.w / 2 + margin, cut.d / 2 + margin];
  const fits = ([x, y]) => [-1, -0.5, 0, 0.5, 1].every((a) => [-1, 0, 1].every((b) => pointInside(ring, x + a * hw, y + b * hd))) &&
    others.every((o) => x + hw < o.x || x - hw > o.x + o.w || y + hd < o.y || y - hd > o.y + o.d);
  const spots = [[wx, wy]];
  for (let x = box.x + hw; x <= box.x + box.w - hw; x += 0.05) for (let y = box.y + hd; y <= box.y + box.d - hd + 0.001; y += 0.02) spots.push([round(x), round(y)]);
  // По глубине место важнее: вырез должен остаться на той же линии, что и желаемое.
  const far = ([x, y]) => Math.abs(x - wx) + 3 * Math.abs(y - wy);
  return spots.filter(fits).sort((a, b) => far(a) - far(b))[0] ?? [wx, wy];
}
/** Точка столешницы на плане. */
export function onPlan(o, [x, y]) {
  const angle = (o.rotation * Math.PI) / 180;
  return [o.x + x * Math.cos(angle) - y * Math.sin(angle), o.y + x * Math.sin(angle) + y * Math.cos(angle)];
}
/** Выпуклые части контура в координатах плана: по ним проверяются пересечения. */
export function worktopFootprint(o, spec) {
  return triangulate(contour(spec.points).ring).filter((t) => t.length === 3).map((t) => t.map((p) => onPlan(o, p)));
}

// --- расчёт ---------------------------------------------------------------

/** Из чего режут столешницу: по группе материала. */
export function sheetOf(materialId) {
  const { group = "", collection = "" } = SURFACE_MAP.get(materialId) ?? {};
  if (collection === "acrylic") return SHEETS.acrylic;
  if (/Камень|Бетон|Керамо|Мрамор|Плитка|Мозаика|Терраццо/i.test(group)) return SHEETS.stone;
  return ["solid"].includes(collection) ? SHEETS.wood : SHEETS.board;
}

/** Площадь, длины обработки, масса и раскладка на листы. */
export function worktopReport(spec, materialId, drop = 0.86) {
  const { ring, sides } = contour(spec.points);
  const holes = spec.cuts.map(cutRing);
  const lengths = Object.fromEntries(SIDE_KINDS.map(([key]) => [key, 0]));
  edgesOf(ring).forEach(([a, b], i) => (lengths[spec.points[sides[i]].side] += Math.hypot(b[0] - a[0], b[1] - a[1])));
  const box = boxOf(ring);
  const outer = Math.abs(signedArea(ring));
  const area = outer - sum(holes, (h) => Math.abs(signedArea(h)));
  const sheet = sheetOf(materialId);
  const extra = lengths.fall * drop + lengths.splash * spec.splash;
  const fits = (box.w <= sheet.size[0] && box.d <= sheet.size[1]) || (box.d <= sheet.size[0] && box.w <= sheet.size[1]);
  return {
    box, area, outer, lengths, sheet, fits, extra, cuts: spec.cuts.length, holesLength: sum(holes, perimeter), perimeter: perimeter(ring),
    weight: (area + extra) * spec.t * sheet.density,
  };
}

/** Пересекаются ли стороны двух контуров: вершины при этом могут лежать снаружи. */
function crosses(a, b) {
  const turn = ([ax, ay], [bx, by], [cx, cy]) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const second = edgesOf(b);
  return edgesOf(a).some(([p, q]) => second.some(([r, s]) => turn(p, q, r) * turn(p, q, s) < -1e-12 && turn(r, s, p) * turn(r, s, q) < -1e-12));
}
/** Что может не получиться. Пороги — ориентиры из инструкций производителей камня, окончательно решает изготовитель. */
export function worktopWarnings(spec, materialId) {
  const notes = [];
  const { ring } = contour(spec.points);
  const holes = spec.cuts.map(cutRing);
  const gap = (a, b) => Math.min(...a.map(([x, y]) => Math.min(...edgesOf(b).map((e) => distanceToSegment(x, y, e)))), ...b.map(([x, y]) => Math.min(...edgesOf(a).map((e) => distanceToSegment(x, y, e)))));
  const title = (i) => `«${CUT_MAP.get(spec.cuts[i].kind).name}»`;
  holes.forEach((h, i) => {
    const small = Math.max(spec.cuts[i].w, spec.cuts[i].d) < 0.08;
    if (!h.every(([x, y]) => pointInside(ring, x, y)) || crosses(h, ring)) notes.push(`Вырез ${title(i)} выходит за край столешницы`);
    else if (gap(h, ring) < (small ? 0.02 : 0.05)) notes.push(`От выреза ${title(i)} до края ${Math.round(gap(h, ring) * 1000)} мм: узкая полоса может треснуть, обычно оставляют от ${small ? 20 : 50} мм`);
    holes.slice(i + 1).forEach((other, j) => {
      const k = i + 1 + j;
      const inside = pointInside(h, ...other[0]) || pointInside(other, ...h[0]) || crosses(h, other);
      if (inside || gap(h, other) < 0.004) notes.push(`Вырезы ${title(i)} и ${title(k)} пересекаются`);
      else if (!small && Math.max(spec.cuts[k].w, spec.cuts[k].d) >= 0.08 && gap(h, other) < 0.05) notes.push(`Между вырезами ${title(i)} и ${title(k)} меньше 50 мм`);
    });
  });
  const report = worktopReport(spec, materialId);
  const stone = report.sheet !== SHEETS.board && report.sheet !== SHEETS.wood;
  if (stone && spec.cuts.some((c) => CUT_MAP.get(c.kind).shape !== "oval" &&
    c.r < 0.00635)) notes.push("Внутренний угол выреза в камне скругляют не меньше чем на 6,35 мм (1/4 дюйма), лучше на 12 мм: в остром углу начинается трещина");
  if (stone && spec.points.length > 3 && innerCorners(spec).some((q) => q.r < 0.0095)) notes.push("Внутренний угол контура из камня скругляют не меньше чем на 9,5 мм (3/8 дюйма)");
  if (!report.fits) notes.push(`Не помещается в один ${report.sheet.name} ${report.sheet.size.map((v) => Math.round(v * 1000)).join(" × ")} мм: понадобится стык. Планируйте его не через вырез`);
  return [...new Set(notes)];
}
/** Вершины, в которых контур вогнут. */
function innerCorners({ points }) {
  const flip = signedArea(points.map((q) => [q.x, q.y])) < 0 ? -1 : 1;
  return points.filter((q, i) => {
    const [a, b] = [points[(i - 1 + points.length) % points.length], points[(i + 1) % points.length]];
    return flip * ((q.x - a.x) * (b.y - q.y) - (q.y - a.y) * (b.x - q.x)) < -EPS && !a.bulge && !q.bulge && a.side !== "wall";
  });
}
