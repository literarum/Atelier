/** Насколько подробно строить детали: сколько граней хватает кругу, дуге и ткани. */

/**
 * Допуски, м. chord — отступление грани от настоящей окружности; straight — упрощённой линии или ткани от заказанной;
 * sharp — фаска тоньше просто острое ребро; fine — до такого радиуса скруглению хватает одной ступени; cells — доля клеток мягкой набивки.
 */
export const FULL_DETAIL = Object.freeze({ chord: 0.0002, straight: 0.0001, sharp: 0.0006, fine: 0.003, cells: 1, least: 8 });
/** Вид издалека: отклонение меньше точки экрана, а граней в несколько раз меньше. */
const FAR = Object.freeze({ chord: 0.0025, straight: 0.0015, sharp: 0.004, fine: 0.014, cells: 0.5, least: 6 });
/** Наибольшее отклонение упрощённой модели от полной, м: по нему выбирается, с какого расстояния её показывать. */
export const FAR_ERROR = 0.003;

let now = FULL_DETAIL;
export const detail = () => now;
/** Выполняет build с допусками для вида издалека. */
export function coarsely(build) {
  now = FAR;
  try {
    return build();
  } finally {
    now = FULL_DETAIL;
  }
}

/** Сколько граней нужно кругу радиуса r, но не больше заказанного. */
export const facets = (r, wanted) => Math.min(wanted, Math.max(now.least, 2 * Math.ceil(Math.PI / Math.acos(1 - Math.min(1, now.chord / Math.max(r, 1e-5))) / 2)));

/** Номера точек, без которых ряд меняет форму: остальные лежат на прямой между соседями. off(i, a, b) — отступление точки i от отрезка a…b. */
export function needed(count, off) {
  const keep = [0];
  for (let end = 2; end < count; end++) {
    const from = keep.at(-1);
    for (let i = from + 1; i < end; i++) {
      if (off(i, from, end) <= now.straight) continue;
      keep.push(end - 1);
      break;
    }
  }
  return count > 1 ? [...keep, count - 1] : keep;
}
/** Отступление точки p от точки отрезка a…b на доле t. */
export const offset = (p, a, b, t) => Math.hypot(...p.map((v, k) => v - a[k] - (b[k] - a[k]) * t));
/** Убирает из ломаной лишние точки прямых участков. */
export function straighten(points) {
  const far = (p, a, b) => {
    const d = b.map((v, k) => v - a[k]);
    const long = d.reduce((sum, v) => sum + v * v, 0);
    return offset(p, a, b, long ? Math.max(0, Math.min(1, p.reduce((sum, v, k) => sum + (v - a[k]) * d[k], 0) / long)) : 0);
  };
  return needed(points.length, (i, a, b) => far(points[i], points[a], points[b])).map((i) => points[i]);
}
