/** Рисунок покрытия пола на плане: швы плитки и планок там же, где в 3D. */
import { finishInfo, layOrigin } from "../../services/finish.js";
import { bounds, outline } from "../../services/geometry.js";
import { tilesOver } from "../../services/tiles.js";
import { zoneParts } from "../../services/zones.js";

/** Мельче этого рисунок сливается в серую заливку. */
const MIN_TILE_PX = 5;

export function tracePolygon(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
/** Готовый контур: у векторного файла свой, у экрана — Path2D. */
export const newPath = (ctx) => ctx.createPath?.() ?? new Path2D();
const paths = new WeakMap();
/** Контуры плиток зоны одной линией. Те же плитки лежат в 3D и считаются в смете. */
function tilePath(ctx, data, room) {
  const box = bounds(zoneParts(data.rooms, room));
  const key = JSON.stringify([room.floor, room.lay, box, data.settings.wallThickness, Boolean(ctx.createPath)]);
  const saved = paths.get(room);
  if (saved?.key === key) return saved;
  const info = finishInfo(room.floor, room.lay);
  const [ox, oy] = layOrigin(data, room);
  const shape = [[[box.x, box.y], [box.x + box.w, box.y], [box.x + box.w, box.y + box.d], [box.x, box.y + box.d]].map(([x, y]) => [x - ox, y - oy])];
  const tiles = info.laid ? tilesOver(info, shape) : null;
  let path = null;
  if (tiles) {
    path = newPath(ctx);
    for (const points of tiles) {
      points.forEach(([x, y], i) => (i ? path.lineTo(x + ox, y + oy) : path.moveTo(x + ox, y + oy)));
      path.closePath();
    }
  }
  const entry = { key, path, least: info.tile ? Math.min(...info.tile) : 0 };
  paths.set(room, entry);
  return entry;
}

export function drawFloorPattern(ctx, data, room, palette, scale) {
  if (!room.floor || room.floor === "plain") return;
  const { path, least } = tilePath(ctx, data, room);
  if (!path || least * scale < MIN_TILE_PX) return;
  ctx.save();
  tracePolygon(ctx, outline(room));
  ctx.clip();
  ctx.strokeStyle = palette.pattern;
  ctx.lineWidth = 1 / scale;
  ctx.stroke(path);
  ctx.restore();
}
