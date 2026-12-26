/** Рамы окон и дверей. */
/** Прямоугольная рама из четырёх брусков; низ — y. */
export function ring(k, slot, w, h, y, bar, depth, z, r = 0.004) {
  for (const s of [-1, 1]) k.box(slot, [s * (w / 2 - bar / 2), y, z], [bar, h, depth], r, { grain: "y" });
  k.box(slot, [0, y, z], [w - 2 * bar, bar, depth], r, { grain: "x" });
  k.box(slot, [0, y + h - bar, z], [w - 2 * bar, bar, depth], r, { grain: "x" });
}
