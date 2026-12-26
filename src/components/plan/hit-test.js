/** Что находится под точкой плана. Порядок — от мелкого и верхнего к крупному и нижнему. */
import { clamp } from "../../core/utils.js";
import { contains } from "../../services/geometry.js";

/** @param reach допуск в метрах: палец толще курсора */
export function hitTest(data, x, y, reach) {
  const { settings } = data;
  const found = (kind, item) => (item ? { kind, id: item.id } : null);
  return (
    (settings.notes && found("annotation", data.annotations.find((a) => distanceToLine(a, x, y) < reach))) ||
    (settings.openings && found("opening", data.openings.findLast((o) => nearOpening(o, x, y, reach)))) ||
    (settings.furniture && found("object", topObject(data.objects, x, y))) ||
    found("room", data.rooms.findLast((r) => contains(r, x, y)))
  );
}

function distanceToLine(a, x, y) {
  const dx = a.x2 - a.x1;
  const dy = a.y2 - a.y1;
  const t = clamp(((x - a.x1) * dx + (y - a.y1) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(x - a.x1 - t * dx, y - a.y1 - t * dy);
}

function nearOpening(o, x, y, reach) {
  const [along, across] = o.axis === "h" ? [x, y] : [y, x];
  return Math.abs(across - o.coord) < Math.max(0.14, reach) && Math.abs(along - o.at) < o.width / 2 + 0.04;
}

/** Ковёр лежит под мебелью, поэтому проверяется последним. */
function topObject(objects, x, y) {
  const under = objects.filter((o) => insideObject(o, x, y));
  return under.findLast((o) => o.type !== "rug") ?? under.at(-1);
}

function insideObject(o, x, y) {
  const angle = (-o.rotation * Math.PI) / 180;
  const dx = x - o.x;
  const dy = y - o.y;
  const localX = dx * Math.cos(angle) - dy * Math.sin(angle);
  const localY = dx * Math.sin(angle) + dy * Math.cos(angle);
  return Math.abs(localX) <= o.w / 2 + 0.04 && Math.abs(localY) <= o.d / 2 + 0.04;
}
