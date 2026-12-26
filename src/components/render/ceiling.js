/** Потолок в 3D: полотно, ярусы, ниша под карниз, световые линии, треки и споты. */
import { ceilingHeight, innerBox, overOf } from "../../services/ceiling.js";
import { outline } from "../../services/geometry.js";
import { triangulate } from "../../services/polygon.js";
import { Kit } from "./kit.js";
import { glowUp } from "./trims.js";
import { Quads } from "./quads.js";

/** Отрезает от многоугольника часть за прямой: axis 0 — x, 1 — y; keep — какая сторона остаётся. */
function clip(polygon, axis, at, keep) {
  const inside = (p) => (p[axis] - at) * keep >= 0;
  return polygon.flatMap((p, i) => {
    const q = polygon[(i + 1) % polygon.length];
    const t = (at - p[axis]) / (q[axis] - p[axis]);
    const cross = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    return [...(inside(p) ? [p] : []), ...(inside(p) !== inside(q) ? [cross] : [])];
  });
}
const fan = (q, polygon, y, origin) => {
  for (let i = 1; i < polygon.length - 1; i++) q.add([polygon[0], polygon[i], polygon[i + 1]].map(([x, z]) => [x, y, z]), [0, -1, 0], [polygon[0], polygon[i], polygon[i + 1]].map(([x, z]) => [x - origin[0],
    z - origin[1]]));
};
const CUTS = { top: (b, w) => [1, b.y + w, 1], bottom: (b, w) => [1, b.y + b.d - w, -1], left: (b, w) => [0, b.x + w, 1], right: (b, w) => [0, b.x + b.w - w, -1] };

/**
 * @param faces внутренние грани стен зоны
 * @returns {{surface, parts: Map<string, object>}} surface — геометрия полотна, parts — остальные детали по материалам
 */
export function buildCeiling(data, room, parts) {
  const { settings } = data;
  const over = overOf(room);
  const box = innerBox(data, room);
  const y = ceilingHeight(settings, room);
  const slab = settings.wallHeight;
  const origin = [box.x, box.y];
  const q = new Quads();
  const k = new Kit();
  const niches = (over.niche?.sides ?? []).map((side) => [side, CUTS[side](box, over.niche.w)]);
  const up = Math.min(slab, y + (over.niche?.d || slab - y));
  for (const part of parts)
    for (const triangle of triangulate(outline(part))) {
      let rest = triangle;
      for (const [, [axis, at, keep]] of niches) {
        fan(q, clip(rest, axis, at, -keep), up, origin);
        rest = clip(rest, axis, at, keep);
      }
      fan(q, rest, y, origin);
    }
  for (const [side] of niches) {
    const { w } = over.niche;
    const flat = side === "top" || side === "bottom";
    const at = side === "top" ? [box.x + box.w / 2, box.y + w] : side === "bottom" ? [box.x + box.w / 2, box.y + box.d - w] : side === "left" ? [box.x + w, box.y + box.d / 2] : [box.x + box.w - w, box.y + box.d / 2];
    if (up > y + 0.002) k.box("main", [at[0], y, at[1]], flat ? [box.w, up - y, 0.006] : [0.006, up - y, box.d], 0.001);
  }
  if (over.frame) tier(k, box, y, over);
  if (over.base === "slats") ribs(k, box, y, 0.1);
  if (over.base === "cassette") for (const [n, along] of [[box.w, 0], [box.d, 1]])
    for (let i = 0.6; i < n; i += 0.6) k.box("main", along ? [box.x + box.w / 2, y - 0.003, box.y + i] : [box.x + i, y - 0.003, box.y + box.d / 2], along ? [box.w, 0.004, 0.024] : [0.024, 0.004, box.d], 0.0008);
  for (const line of over.lines) lightLine(k, line, box, y);
  for (const { x, y: z, r } of over.spots) {
    k.at([box.x + x, y, box.y + z], () => {
      k.lathe("spot", [0, 0, 0], [[r * 0.72, 0.001], [r * 0.76, -0.004], [r, -0.003], [r, 0.001]], { sides: 32 });
      k.cyl("glow", [0, -0.0016, 0], r * 0.72, 0.002, { sides: 28, bevel: 0.0002 });
    });
  }
  return { surface: q.geometry(), parts: k.count ? k.finish().still : new Map() };
}
/** Нижний ярус по периметру и свет, спрятанный за его кромкой. */
function tier(k, { x, y: z, w, d }, y, { frame }) {
  const f = Math.min(frame.w, w / 2 - 0.05, d / 2 - 0.05);
  const low = y - frame.drop;
  for (const [cx, cz, a, b] of [[x + w / 2, z + f / 2, w, f], [x + w / 2, z + d - f / 2, w, f], [x + f / 2, z + d / 2, f, d - 2 * f], [x + w - f / 2, z + d / 2, f, d - 2 * f]]) k.box("main", [cx, low, cz], [a,
    frame.drop - (frame.lit ? 0.05 : 0), b], 0.0008);
  if (!frame.lit) return;
  for (const [cx, cz, a, b] of [[x + w / 2, z + f - 0.03, w - 2 * f, 0.012], [x + w / 2, z + d - f + 0.03, w - 2 * f, 0.012], [x + f - 0.03, z + d / 2, 0.012, d - 2 * f], [x + w - f + 0.03, z + d / 2, 0.012,
    d - 2 * f]]) glowUp(k, [cx, y - 0.044, cz], a, b);
}
function ribs(k, { x, y: z, w, d }, y, step) {
  for (let i = 0; i < Math.floor(w / step); i++) k.box("main", [x + (i + 0.5) * step, y - 0.012, z + d / 2], [step - 0.012, 0.012, d], 0.002, { grain: "z" });
}
function lightLine(k, { kind, points, closed, w, off, heads = 4 }, box, y) {
  const lit = off ? "opal" : "glow";
  const ring = closed ? [...points, points[0]] : points;
  const n = ring.length - 1;
  ring.slice(0, n).forEach((p, i) => {
    const q = ring[i + 1];
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (length < 0.001) return;
    const joined = n > 1 ? w : 0;
    k.at([box.x + (p[0] + q[0]) / 2, y, box.y + (p[1] + q[1]) / 2], () => {
      if (kind === "track") {
        k.box("dark", [0, -0.0015, 0], [length + joined, 0.003, w], 0.0006);
        for (const s of [-1, 1]) k.box("track", [0, -0.003, s * (w / 2 - 0.0015)], [length + joined, 0.004, 0.003], 0.0006);
        const own = Math.max(1, Math.round(heads / n));
        for (let j = 0; j < own; j++) k.at([-length / 2 + ((j + 0.5) * length) / own, 0, 0], () => {
          k.cyl("track", [0, -0.05, 0], 0.006, 0.048, { sides: 12 });
          k.at([0, -0.05, 0], () => {
            k.cyl("track", [0, -0.12, 0], 0.022, 0.12, { sides: 28, bevel: 0.002 });
            k.cyl(lit, [0, -0.1206, 0], 0.017, 0.002, { sides: 24, bevel: 0.0003 });
          }, { rz: 18 * (j % 2 ? 1 : -1) });
        });
        return;
      }
      if (kind === "slot") k.box("dark", [0, -0.001, 0], [length + joined, 0.002, w], 0.0004);
      k.box(lit, [0, -0.0022, kind === "slot" ? -w * 0.32 : 0], [length + joined, 0.0026, kind === "slot" ? w * 0.22 : w], 0.0006);
    }, { ry: (-Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI });
  });
}
