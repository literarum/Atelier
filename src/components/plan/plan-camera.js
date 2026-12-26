/** Камера плана: масштаб в пикселях на метр и сдвиг начала координат. */
import { clamp } from "../../core/utils.js";

export const MIN_SCALE = 0.25;
const MAX_SCALE = 400;

/** Сдвиг и масштаб вокруг точки экрана (x, y). */
export function moveCamera(camera, { x, y, dx, dy, scale }) {
  const next = clamp(camera.scale * scale, MIN_SCALE, MAX_SCALE);
  const ratio = next / camera.scale;
  return { scale: next, ox: x + dx + (camera.ox - x) * ratio, oy: y + dy + (camera.oy - y) * ratio };
}
/** Положение на пути между двумя, t от 0 до 1. Масштаб за равное время меняется в равное число раз: так приближение кажется ровным. */
export function between(from, to, t) {
  if (t >= 1) return to;
  const k = 1 - (1 - t) ** 3;
  const scale = from.scale * (to.scale / from.scale) ** k;
  const share = Math.abs(to.scale - from.scale) < 1e-6 ? k : (scale - from.scale) / (to.scale - from.scale);
  return { scale, ox: from.ox + (to.ox - from.ox) * share, oy: from.oy + (to.oy - from.oy) * share };
}
