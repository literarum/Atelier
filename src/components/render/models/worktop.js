/** Столешница по контуру из services/worktop.js: профиль кромки, вырезы, бортики, боковины и техника в вырезах. */
import { contour, cutRing, presetWorktop } from "../../../services/worktop.js";
import { CUT_MAP } from "../../../data/worktop-options.js";
import { hob } from "./appliances.js";
import { faucet } from "./bath.js";
import { sink } from "./home.js";
import { face, plate, skin } from "../plate.js";
import { Quads } from "../quads.js";

const bow = (from, to, n, at) => Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n));
const HALF = Math.PI / 2;

/** Профиль кромки снизу вверх: [отступ внутрь, высота]. */
function profile(edge, t) {
  const round = (r, low) => [
    ...(low ? bow(0, HALF, 5, (a) => [low * (1 - Math.sin(a)), low * (1 - Math.cos(a))]) : [[0, 0]]),
    ...bow(0, HALF, Math.max(4, Math.round(r / 0.0016)), (a) => [r * (1 - Math.cos(a)), t - r + r * Math.sin(a)]),
  ];
  switch (edge) {
    case "r3": return round(Math.min(0.003, t / 2), 0.001);
    case "r9": return round(Math.min(0.009, t * 0.6), 0.001);
    case "half": return round(Math.min(0.03, t * 0.8), 0.001);
    case "full": return bow(-HALF, HALF, 16, (a) => [(t / 2) * (1 - Math.cos(a)), t / 2 + (t / 2) * Math.sin(a)]);
    case "bevel": return [[0, 0], [0, t - Math.min(0.006, t / 2)], [Math.min(0.006, t / 2), t]];
    case "shark": return [[Math.min(0.045, t * 1.4), 0], [0, t - Math.min(0.006, t / 3)], [0, t - 0.001], [0.001, t]];
    case "ogee": {
      const s = Math.min(t, 0.04);
      return [[0, 0], ...bow(0, 1, 14, (u) => [s * 0.45 * u * u * (3 - 2 * u), t - s * 0.62 * (1 - u)])];
    }
    default: return round(Math.min(0.001, t / 4), 0.0008);
  }
}

/** Строит столешницу: y — низ плиты, drop — сколько от неё до пола. */
export function buildWorktop(k, spec, { y = 0, drop = 0.86, slot = "top", gas = false } = {}) {
  const { t, grain } = spec;
  const { ring, sides } = contour(spec.points);
  const kind = (i) => spec.points[sides[(i + ring.length) % ring.length]].side;
  const free = (i) => kind(i) === "open" && kind(i - 1) === "open";
  const levels = profile(spec.edge, t).map(([x, h]) => [spec.skirt > t && h < t / 2 ? 0 : x, h]);
  const angle = (grain * Math.PI) / 180;
  const turn = ([x, z]) => [x * Math.cos(angle) + z * Math.sin(angle), z * Math.cos(angle) - x * Math.sin(angle)];
  const holes = spec.cuts.map((c) => cutRing(c).toReversed());
  const q = new Quads();
  const outer = skin(q, ring, levels, { hold: (i) => (free(i) ? 1 : 0) });
  const arris = [[0, 0], [0, t - 0.0008], [0.0008, t]];
  const rims = holes.map((h) => skin(q, h, arris));
  face(q, outer(levels.at(-1)[0]), rims.map((r) => r(0.0008)), t, true, turn);
  face(q, outer(levels[0][0]), rims.map((r) => r(0)), 0, false, turn);
  if (spec.skirt > t) lowered(q, ring, (i) => kind(i) === "open", spec.skirt - t);
  k.add(slot, q.geometry(), [0, y, 0]);
  borders(k, spec, { ring, sides, y, drop, slot });
  for (const c of spec.cuts) if (!c.bare) device(k, c, y + t, gas);
}

/** Утолщённая кромка: тонкая плита выглядит массивной. */
function lowered(q, ring, open, height) {
  const n = ring.length;
  const inner = skin(new Quads(), ring, [[0, 0], [0.02, 1]])(0.02);
  for (let i = 0; i < n; i++) {
    if (!open(i)) continue;
    const j = (i + 1) % n;
    const [a, b, c, d] = [ring[i], ring[j], inner[j], inner[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const out = [(b[1] - a[1]) / l, 0, (a[0] - b[0]) / l];
    const wall = (p, r, normal) => q.add([[p[0], -height, p[1]], [r[0], -height, r[1]], [r[0], 0, r[1]], [p[0], 0, p[1]]], normal, [[0, 0], [l, 0], [l, height], [0, height]]);
    wall(a, b, out);
    wall(d, c, out.map((v) => -v));
    q.add([a, b, c, d].map(([x, z]) => [x, -height, z]), [0, -1, 0], [[0, 0], [l, 0], [l, 0.02], [0, 0.02]]);
  }
}

/** Бортики у стены и боковины до пола: цельные полосы вдоль контура, на углах сходятся под 45°, по дуге идут гладко. */
function borders(k, spec, { ring, sides, y, drop, slot }) {
  const { t } = spec;
  const n = ring.length;
  const kind = (i) => spec.points[sides[((i % n) + n) % n]].side;
  for (const [side, thick, low, high] of [["splash", Math.min(t, 0.02), y + t, spec.splash], ["fall", t, y - drop, drop]]) {
    if (high <= 0.002 || !ring.some((_, i) => kind(i) === side)) continue;
    const mitred = skin(new Quads(), ring, [[0, 0], [thick, 1]])(thick);
    const closed = ring.every((_, i) => kind(i) === side);
    for (let i = 0; i < n; i++) {
      if (kind(i) !== side || (closed ? i > 0 : kind(i - 1) === side)) continue;
      let count = 1;
      while (count < n && kind(i + count) === side) count++;
      const at = Array.from({ length: count + 1 }, (_, c) => (i + c) % n);
      // У свободного конца полоса срезана поперёк, а не под углом соседней стороны.
      const square = (from, to, end) => {
        const [a, b] = [ring[from], ring[to]];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [ring[end][0] - ((b[1] - a[1]) / l) * thick, ring[end][1] + ((b[0] - a[0]) / l) * thick];
      };
      const inner = at.map((v) => mitred[v]);
      if (!closed) {
        inner[0] = square(at[0], at[1], at[0]);
        inner[count] = square(at[count - 1], at[count], at[count]);
      }
      k.add(slot, plate([...at.map((v) => ring[v]), ...inner.toReversed()], [], high, 0.0012), [0, low, 0]);
    }
  }
}

/** Что стоит в вырезе: сама техника берётся из общих моделей. */
function device(k, c, y, gas) {
  const { device: name } = CUT_MAP.get(c.kind);
  const place = (build) => k.at([c.x, y, c.y], build, { ry: -(c.angle ?? 0) });
  switch (name) {
    case "sink":
    case "sink2":
      return place(() => k.at([0, -0.2, 0], () => k.as({ main: "steel" }, () => sink(k, { w: c.w - 0.006, d: c.d - 0.006, h: 0.2 }, { n: name === "sink2" ? 2 : 1, tap: false }))));
    case "bowl":
      return place(() => k.lathe("ceramic", [0, -0.14, 0], [
        [0, 0], [c.w * 0.24, 0], [c.w * 0.42, 0.05], [c.w * 0.5, 0.13], [c.w * 0.53, 0.142], [c.w * 0.53, 0.148], [c.w * 0.49, 0.147], [c.w * 0.4, 0.06], [c.w * 0.2, 0.012], [0, 0.01],
      ], { sides: 80, sz: c.d / c.w }));
    case "hob":
    case "hob2":
      return place(() => hob(k, { w: c.w + 0.03, d: c.d + 0.03, h: 0.03 }, { n: name === "hob2" ? 2 : 4, gas }));
    case "tap":
      return place(() => k.at([0, 0, 0.06], () => faucet(k, { w: 0.05, d: 0.18, h: 0.34 }, { kind: "arc" })));
    case "socket":
      return place(() => {
        k.cyl("steel", [0, 0, 0], c.w / 2 + 0.006, 0.004, { bevel: 0.0015, sides: 56 });
        k.cyl("dark", [0, 0.004, 0], c.w / 2 - 0.004, 0.0015, { bevel: 0.0005, sides: 56 });
      });
    case "cable":
      return place(() => {
        k.lathe("black", [0, 0, 0], [[c.w / 2 - 0.008, -0.004], [c.w / 2 + 0.006, 0], [c.w / 2 + 0.004, 0.004], [c.w / 2 - 0.008, 0.004]], { sides: 56 });
        k.cyl("dark", [0, -0.004, 0], c.w / 2 - 0.006, 0.004, { sides: 48 });
      });
    case "grille": {
      const n = Math.max(2, Math.round(c.d / 0.012));
      return place(() => {
        for (let i = 0; i < n; i++) k.box("steel", [0, -0.012, -c.d / 2 + (c.d * (i + 0.5)) / n], [c.w - 0.002, 0.012, 0.005], 0.001);
      });
    }
    default:
      return null;
  }
}

/** Отдельная столешница из каталога. */
export function worktop(k, o, p) {
  buildWorktop(k, o.worktop ?? presetWorktop(p.preset), { drop: o.z ?? 0.86, slot: "main" });
}
