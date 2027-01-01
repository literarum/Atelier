/** Внутренние грани стен: по ним считаются отделка, плинтус и рисуются материалы в 3D. */
import { sum } from "../core/utils.js";
import { DEFAULT_FINISH } from "../data/materials.js";
import { contains, corners } from "./geometry.js";
import { pointAt, project } from "./lines.js";
import { cutouts } from "./sections.js";
import { activeOpenings, activeWalls, onWall, placeOn, wallBox, wallThickness } from "./walls.js";
import { cornerReach } from "./junctions.js";
import { zoneKey } from "./zones.js";

const NODE = 0.02;

/** Насколько грань выступает за осевую точку конца стены из-за толщины поперечной стены. */
function reachAt(wall, at, walls, settings) {
  const [x, y] = pointAt(wall, at);
  let reach = 0;
  for (const other of walls) {
    if (other === wall) continue;
    const { along, across } = project(other, x, y);
    if (Math.abs(across) > NODE || along < other.start - NODE || along > other.end + NODE) continue;
    if (other.axis === wall.axis && (wall.axis !== "s" || Math.abs(other.angle - wall.angle) < 0.2)) return 0;
    reach = Math.max(reach, wallThickness(other, settings) / 2);
  }
  return reach;
}

/** Часть отрезка [from, to] грани, скрытая блоком другой стены. */
function hiddenSpan(wall, offset, from, to, box) {
  const [p, q] = [pointAt(wall, from, offset), pointAt(wall, to, offset)];
  let [low, high] = [0, 1];
  const outline = corners(box);
  for (let i = 0; i < 4; i++) {
    const [a, b] = [outline[i], outline[(i + 1) % 4]];
    const side = ([x, y]) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    const [sp, sq] = [side(p), side(q)];
    if (sp < 0 && sq < 0) return null;
    if (sp < 0) low = Math.max(low, sp / (sp - sq));
    else if (sq < 0) high = Math.min(high, sp / (sp - sq));
  }
  return high > low ? [from + (to - from) * low, from + (to - from) * high] : null;
}

/** @returns {{wall, side, room, spans, length, openings, finish}[]} видимые изнутри грани действующих стен */
export function wallFaces(data) {
  const { settings } = data;
  const walls = activeWalls(data).filter((w) => !w.balconyExterior);
  const boxes = new Map(walls.map((w) => [w, wallBox(w, w.start, w.end, wallThickness(w, settings))]));
  const openings = activeOpenings(data);
  const turns = walls.some((w) => w.axis === "s") ? cornerReach(walls, settings, true) : new Map();
  return walls.flatMap((wall) => {
    const reach = [reachAt(wall, wall.start, walls, settings), reachAt(wall, wall.end, walls, settings)];
    return [-1, 1].flatMap((side) => {
      // У косого угла длина грани зависит от стороны: внутри она короче, снаружи длиннее.
      const [before, after] = reach.map((by, end) => turns.get(wall)?.[side][end] || by);
      const [from, to] = [wall.start - before, wall.end + after];
      if (to - from < 0.001) return [];
      const offset = side * (wallThickness(wall, settings) / 2 + 0.001);
      let spans = [[from, to]];
      for (const other of walls) {
        if (other === wall) continue;
        const hidden = hiddenSpan(wall, offset, from, to, boxes.get(other));
        if (hidden) spans = spans.flatMap(([a, b]) => [[a, Math.min(b, hidden[0])], [Math.max(a, hidden[1]), b]]).filter(([a, b]) => b - a > 0.001);
      }
      if (!spans.length) return [];
      const middle = (spans[0][0] + spans.at(-1)[1]) / 2;
      const [x, y] = pointAt(wall, middle, side * (wallThickness(wall, settings) / 2 + 0.03));
      const room = data.rooms.find((r) => contains(r, x, y));
      if (!room) return [];
      const key = side < 0 ? "finishA" : "finishB";
      return [{
        wall, side, room, spans, key, length: sum(spans, ([a, b]) => b - a),
        openings: openings.filter((o) => onWall(o, wall)).flatMap((o) => cutouts({ ...o, at: placeOn(wall, o) })),
        finish: wall[key] ?? room.finish ?? DEFAULT_FINISH,
      }];
    });
  });
}
export const facesOf = (faces, room) => faces.filter((f) => zoneKey(f.room) === zoneKey(room));
