/** Конструкция, начерченная на плане: размеры берутся из протяжки, спинка поворачивается к ближайшей стене. */
import { round } from "../core/utils.js";
import { newObject } from "./editing.js";
import { endpoints } from "./lines.js";
import { activeWalls, wallThickness } from "./walls.js";

/** Ближе этого конструкция встаёт вплотную к стене. */
const TO_WALL = 0.35;
/** Протяжка короче — это нажатие дрогнувшей рукой: берётся размер из каталога. */
const SHORT = 0.05;

/** Ближайшая стена: точка на её оси, направление вдоль и расстояние до грани. */
function nearestWall(x, y, data) {
  let best = null;
  for (const wall of activeWalls(data)) {
    const [[ax, ay], [bx, by]] = endpoints(wall);
    const length = Math.hypot(bx - ax, by - ay);
    if (!length) continue;
    const [ux, uy] = [(bx - ax) / length, (by - ay) / length];
    const along = Math.min(length, Math.max(0, (x - ax) * ux + (y - ay) * uy));
    const [px, py] = [ax + ux * along, ay + uy * along];
    const half = wallThickness(wall, data.settings) / 2;
    const gap = Math.hypot(x - px, y - py) - half;
    if (!best || gap < best.gap) best = { px, py, ux, uy, half, gap };
  }
  return best;
}
/** Ставит спинку предмета к грани стены, лицом в комнату. */
function backToWall(o, wall) {
  let [nx, ny] = [-wall.uy, wall.ux];
  if ((o.x - wall.px) * nx + (o.y - wall.py) * ny < 0) [nx, ny] = [-nx, -ny];
  // Лицо предмета без поворота смотрит вдоль +y плана.
  o.rotation = ((Math.round((Math.atan2(-nx, ny) * 180) / Math.PI) % 360) + 360) % 360;
  const away = wall.half + o.d / 2;
  const off = (o.x - wall.px) * nx + (o.y - wall.py) * ny;
  o.x = round(o.x + nx * (away - off));
  o.y = round(o.y + ny * (away - off));
}
/**
 * @param from,to точки протяжки; без to — нажатие
 * @param mode "line" | "rect" | "point"
 */
export function structureAt(type, mode, from, to, data) {
  const o = newObject(type, from.x, from.y);
  const [dx, dy] = to ? [to.x - from.x, to.y - from.y] : [0, 0];
  const length = Math.hypot(dx, dy);
  const wall = nearestWall(from.x + dx / 2, from.y + dy / 2, data);
  if (mode === "point" || length < SHORT) {
    if (wall && wall.gap < TO_WALL + o.d / 2) backToWall(o, wall);
    return o;
  }
  o.x = round(from.x + dx / 2);
  o.y = round(from.y + dy / 2);
  if (mode === "line") {
    o.w = round(length);
    o.rotation = round((((Math.atan2(dy, dx) * 180) / Math.PI) % 360 + 360) % 360, 2);
    const parallel = wall && Math.abs((dx * wall.uy - dy * wall.ux) / length) < 0.05;
    if (parallel && wall.gap < TO_WALL) backToWall(o, wall);
    return o;
  }
  const size = [Math.max(SHORT, Math.abs(dx)), Math.max(SHORT, Math.abs(dy))].map((v) => round(v));
  if (wall && wall.gap < TO_WALL + Math.min(...size) / 2) {
    const sideways = Math.abs(wall.uy) > 0.7;
    [o.w, o.d] = sideways ? [size[1], size[0]] : size;
    backToWall(o, wall);
  } else [o.w, o.d] = size;
  return o;
}
