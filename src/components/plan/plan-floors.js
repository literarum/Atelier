/** Рисунок покрытия пола на плане. Линии идут по сетке модели, поэтому стыкуются между частями зоны. */
import { FLOOR_MAP } from "../../data/materials.js";
import { outline } from "../../services/geometry.js";

/** Мельче этого рисунок сливается в серую заливку. */
const MIN_TILE_PX = 5;

export function tracePolygon(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
const range = function* (from, to, step) {
  for (let v = Math.ceil(from / step - 1e-9) * step; v < to; v += step) yield v;
};

function grid(ctx, { x, y, w, d }, [tw, td], stagger) {
  let row = Math.floor(y / td);
  for (const line of range(y, y + d + td, td)) {
    ctx.moveTo(x, line);
    ctx.lineTo(x + w, line);
    const shift = stagger ? ((((row % 3) + 3) % 3) * tw) / 3 : 0;
    for (const v of range(x - shift, x + w, tw)) {
      ctx.moveTo(v + shift, line - td);
      ctx.lineTo(v + shift, line);
    }
    row++;
  }
}
/** «Ёлочка»: дощечки под 45° сходятся в колонках. */
function herringbone(ctx, { x, y, w, d }, [length, width]) {
  const column = length / Math.SQRT2;
  const step = width * Math.SQRT2;
  let index = Math.floor(x / column);
  for (const left of range(x - column, x + w, column)) {
    const up = (index++ % 2 + 2) % 2 ? 1 : -1;
    for (const v of range(y - column, y + d + column, step)) {
      ctx.moveTo(left, v);
      ctx.lineTo(left + column, v + up * column);
    }
    ctx.moveTo(left, y);
    ctx.lineTo(left, y + d);
  }
}

export function drawFloorPattern(ctx, room, palette, scale) {
  const material = FLOOR_MAP.get(room.floor);
  if (!material?.tile || material.tile[1] * scale < MIN_TILE_PX) return;
  ctx.save();
  tracePolygon(ctx, outline(room));
  ctx.clip();
  ctx.beginPath();
  if (material.id === "parquet") herringbone(ctx, room, material.tile);
  else grid(ctx, room, material.tile, material.id === "laminate");
  ctx.strokeStyle = palette.pattern;
  ctx.lineWidth = 1 / scale;
  ctx.stroke();
  ctx.restore();
}
