/** Какое место занимает предмет на полу. Угловая столешница и угловой диван не занимают свой внутренний угол. */
import { sum } from "../core/utils.js";
import { isFlat, shapeOf } from "../data/catalog.js";
import { topOf } from "./furnish.js";
import { corners, distanceToBox, insideUnion, outline, polyArea, polysOverlap } from "./geometry.js";
import { conflictsDoor, conflictsDoorShape } from "./openings.js";
import { boxOf, clipConvex, distanceToSegment, edgesOf, pointInside, triangulate } from "./polygon.js";
import { wallBlocks } from "./walls.js";
import { worktopFootprint } from "./worktop.js";

const HEAD_ROOM = 2.1;
/** Ширина посадочной части углового дивана — та же, что в модели и на плане. */
export const cornerSeat = ({ w, d }) => Math.min(0.9, w * 0.4, d * 0.6);

const cache = new WeakMap();
/** Выпуклые части предмета в координатах плана. */
export function partsOf(o) {
  const key = `${o.x}|${o.y}|${o.w}|${o.d}|${o.rotation}`;
  const saved = cache.get(o);
  if (saved?.key === key && saved.worktop === o.worktop) return saved.parts;
  const parts = split(o);
  cache.set(o, { key, worktop: o.worktop, parts });
  return parts;
}
function split(o) {
  const shape = shapeOf(o);
  if (shape === "worktop") return worktopFootprint(o, topOf(o));
  if (shape === "cornersofa") {
    const s = cornerSeat(o);
    const at = (x, y, w, d) => {
      const a = (o.rotation * Math.PI) / 180;
      return corners({ x: o.x + x * Math.cos(a) - y * Math.sin(a), y: o.y + x * Math.sin(a) + y * Math.cos(a), w, d, rotation: o.rotation });
    };
    return [at(0, -o.d / 2 + s / 2, o.w, s), at(-o.w / 2 + s / 2, s / 2, s, o.d - s)];
  }
  return [corners(o)];
}
const simple = (o) => partsOf(o).length === 1;

export const objectsOverlap = (a, b, tol = 0) => polysOverlap(corners(a), corners(b), tol) && ((simple(a) && simple(b)) || partsOf(a).some((p) => partsOf(b).some((q) => polysOverlap(p, q, tol))));
export const hitsWall = (o, wall, data) => wallBlocks(wall, data, o.h).some((block) => partsOf(o).some((p) => polysOverlap(p, corners(block), 0.005)));
/** Предмет целиком стоит на полу помещений. */
export function standsInside(o, rooms) {
  if (simple(o)) return insideUnion(o, rooms);
  const pieces = rooms.flatMap((r) => triangulate(outline(r)));
  return partsOf(o).every((part) => sum(pieces, (t) => { const q = clipConvex(part, t); return q.length > 2 ? polyArea(q) : 0; }) >= polyArea(part) - 0.0002);
}
/** Ковёр двери не мешает, полка над головой тоже. */
export const blocksDoor = (o) => !isFlat(o) && (o.z ?? 0) < HEAD_ROOM;
export const doorsHit = (o, data) => (simple(o) ? conflictsDoor(o, data) : conflictsDoorShape(partsOf(o), data));
export const covers = (o, x, y, reach = 0) => {
  const box = boxOf(corners(o));
  if (x < box.x - reach || x > box.x + box.w + reach || y < box.y - reach || y > box.y + box.d + reach) return false;
  return partsOf(o).some((p) => pointInside(p, x, y));
};
/** Расстояние от точки до предмета с учётом его настоящего контура. */
export function gapTo(o, x, y) {
  if (simple(o)) return distanceToBox(o, x, y);
  return Math.min(...partsOf(o).map((p) => (pointInside(p, x, y) ? 0 : Math.min(...edgesOf(p).map((e) => distanceToSegment(x, y, e))))));
}
