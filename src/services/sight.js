/** Что видно из точки: луч идёт по плану и останавливается у глухих участков стен. */
import { pointAt } from "./lines.js";
import { solidSpans } from "./walls.js";

/** Точек на сторону предмета: чем их больше, тем уже щель, через которую он ещё найдётся. */
const GRID = 5;
const STEP = 0.45;
const MARGIN = 0.06;

/** Пересекает ли отрезок (x, y) → (px, py) участок стены. */
function crosses(x, y, px, py, [ax, ay, bx, by]) {
  const side = (qx, qy, rx, ry, sx, sy) => (rx - qx) * (sy - qy) - (ry - qy) * (sx - qx);
  return side(x, y, px, py, ax, ay) > 0 !== side(x, y, px, py, bx, by) > 0 && side(ax, ay, bx, by, x, y) > 0 !== side(ax, ay, bx, by, px, py) > 0;
}

/**
 * Проверка видимости с места (x, y). Двери считаются открытыми, а окна прозрачными: лишний предмет стоит немного времени,
 * пропущенный — дыра в кадре. @returns {(o: {x, y, w, d, rotation}) => boolean}
 */
export function sightFrom({ walls, openings }, x, y) {
  const solid = walls.filter((w) => !w.balconyExterior).flatMap((w) => solidSpans(w, openings).map(([a, b]) => [...pointAt(w, a), ...pointAt(w, b)]));
  return (o) => {
    const angle = ((o.rotation ?? 0) * Math.PI) / 180;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const [w, d] = [o.w + MARGIN * 2, o.d + MARGIN * 2];
    const long = Math.max(GRID, Math.ceil(w / STEP));
    for (let i = 0; i < long; i++)
      for (let j = 0; j < GRID; j++) {
        const [u, v] = [(i / (long - 1) - 0.5) * w, (j / (GRID - 1) - 0.5) * d];
        const [px, py] = [o.x + u * c - v * s, o.y + u * s + v * c];
        if (!solid.some((line) => crosses(x, y, px, py, line))) return true;
      }
    return false;
  };
}
