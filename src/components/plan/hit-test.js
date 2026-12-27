/** Что находится под точкой плана. Порядок — от мелкого и верхнего к крупному и нижнему. */
import { isFlat } from "../../data/catalog.js";
import { contains } from "../../services/geometry.js";
import { canPick } from "../../services/layers.js";
import { project } from "../../services/lines.js";
import { covers, partsOf } from "../../services/occupancy.js";
import { distanceToSegment } from "../../services/polygon.js";
import { activeOpenings, allWalls, existsIn, wallThickness } from "../../services/walls.js";

const POINT_RADIUS = 0.14;

/** @param reach допуск в метрах: палец толще курсора */
export function hitTest(data, x, y, reach) {
  const { settings } = data;
  const found = (kind, item) => (item ? { kind, id: item.id } : null);
  const free = (kind, item) => canPick(settings, kind, item, "plan");
  const openings = settings.phase === "plan" ? data.openings : activeOpenings(data);
  return (
    (settings.comments !== false && found("comment", (data.comments ?? []).findLast((c) => Math.hypot(c.x + reach - x, c.y - reach - y) < reach * 1.8))) ||
    (settings.notes && found("annotation", data.annotations.find((a) => distanceToSegment(x, y, [[a.x1, a.y1], [a.x2, a.y2]]) < reach))) ||
    (settings.utilities && found("point", data.points.findLast((p) => free("point", p) && Math.hypot(p.x - x, p.y - y) < Math.max(POINT_RADIUS, reach)))) ||
    (settings.openings && found("opening", openings.findLast((o) => free("opening", o) && nearOpening(o, x, y, reach)))) ||
    (settings.furniture && found("object", topObject(data.objects.filter((o) => free("object", o)), x, y))) ||
    (settings.walls && free("wall") && found("wall", nearestWall(data, x, y, reach))) ||
    found("room", data.rooms.findLast((r) => contains(r, x, y)))
  );
}

function nearOpening(o, x, y, reach) {
  const { along, across } = project(o, x, y);
  return Math.abs(across) < Math.max(0.14, reach) && Math.abs(along - o.at) < o.width / 2 + 0.04;
}
function nearestWall(data, x, y, reach) {
  const { settings } = data;
  const near = allWalls(data).filter((w) => settings.phase === "plan" || existsIn(w, settings.phase)).flatMap((wall) => {
    const { along, across } = project(wall, x, y);
    const limit = Math.max(wallThickness(wall, settings) / 2 + 0.01, reach * 0.6);
    return Math.abs(across) < limit && along >= wall.start && along <= wall.end ? [{ wall, distance: Math.abs(across) }] : [];
  });
  return near.sort((a, b) => a.distance - b.distance)[0]?.wall;
}

/** Ковёр лежит под мебелью и проверяется последним; из остальных выбирается меньший, иначе его не достать. */
function topObject(objects, x, y) {
  const under = objects.filter((o) => insideObject(o, x, y));
  const standing = under.filter((o) => !isFlat(o));
  return standing.sort((a, b) => a.w * a.d - b.w * b.d)[0] ?? under.at(-1);
}

function insideObject(o, x, y) {
  if (partsOf(o).length > 1) return covers(o, x, y);
  const angle = (-o.rotation * Math.PI) / 180;
  const dx = x - o.x;
  const dy = y - o.y;
  const localX = dx * Math.cos(angle) - dy * Math.sin(angle);
  const localY = dx * Math.sin(angle) + dy * Math.cos(angle);
  return Math.abs(localX) <= o.w / 2 + 0.04 && Math.abs(localY) <= o.d / 2 + 0.04;
}
