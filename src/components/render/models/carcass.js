/** Полые корпуса и повторяющиеся детали: у техники и мебели внутри не сплошной блок, а настоящее нутро. */

/** Ящик без передней стенки: z — середина глубины, t — толщина стенок, back — толщина задней. */
export function hollow(k, slot, [x, y, z], [w, h, d], t = 0.02, { lining = slot, back = t, floor = t, top = t } = {}) {
  for (const s of [-1, 1]) k.box(slot, [x + s * (w / 2 - t / 2), y, z], [t, h, d], 0.002);
  k.box(slot, [x, y, z], [w - 2 * t, floor, d], 0.001);
  k.box(slot, [x, y + h - top, z], [w - 2 * t, top, d], 0.001);
  k.box(slot, [x, y + floor, z - d / 2 + back / 2], [w - 2 * t, h - floor - top, back], 0.001);
  if (lining === slot) return;
  const [iw, ih, id] = [w - 2 * t, h - floor - top, d - back];
  const e = 0.0015;
  for (const s of [-1, 1]) k.box(lining, [x + s * (iw / 2 - e / 2), y + floor, z + back / 2], [e, ih, id], 0);
  for (const at of [y + floor, y + h - top - e]) k.box(lining, [x, at, z + back / 2], [iw, e, id], 0);
  k.box(lining, [x, y + floor, z - d / 2 + back + e / 2], [iw, ih, e], 0);
}
/** Панель w × h с круглым отверстием радиуса r в точке (cx, cy): люк стиральной машины. */
export function holed(k, slot, [x, y, z], [w, h], [cx, cy], r) {
  k.sheet(slot, [x, y, z], (u, v) => {
    const a = v * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const far = Math.min((c > 0 ? w / 2 - cx : w / 2 + cx) / Math.max(1e-6, Math.abs(c)), (s > 0 ? h - cy : cy) / Math.max(1e-6, Math.abs(s)));
    const q = far + (r - far) * u;
    return [cx + c * q, cy + s * q, 0];
  }, 2, 128, [h, w * 3]);
}
/** Решётка из прутков: полка духовки, корзина. */
export function grate(k, slot, [x, y, z], [w, d], step = 0.035, r = 0.0019) {
  k.tube(slot, [[x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2]], r * 1.7, { closed: true, sides: 6 });
  const n = Math.max(2, Math.round(w / step));
  for (let i = 1; i < n; i++) k.tube(slot, [[x - w / 2 + (w * i) / n, y, z - d / 2], [x - w / 2 + (w * i) / n, y, z + d / 2]], r, { sides: 5 });
}
export function wireBasket(k, slot, [x, y, z], [w, h, d], step = 0.05) {
  grate(k, slot, [x, y, z], [w, d], step);
  for (const at of [h * 0.5, h]) k.tube(slot, [[x - w / 2, y + at, z - d / 2], [x + w / 2, y + at, z - d / 2], [x + w / 2, y + at, z + d / 2], [x - w / 2, y + at, z + d / 2]], 0.0028, { closed: true, sides: 6 });
  const side = (n, f) => {
    for (let i = 0; i <= n; i++) k.tube(slot, f(i / n), 0.0016, { sides: 5 });
  };
  for (const s of [-1, 1]) {
    side(Math.round(w / step), (t) => [[x - w / 2 + w * t, y, z + (s * d) / 2], [x - w / 2 + w * t, y + h, z + (s * d) / 2]]);
    side(Math.round(d / step), (t) => [[x + (s * w) / 2, y, z - d / 2 + d * t], [x + (s * w) / 2, y + h, z - d / 2 + d * t]]);
  }
}
/** Открытый лоток: ящик холодильника, противень, корзина. */
export function bin(k, slot, [x, y, z], [w, h, d], t = 0.004) {
  k.box(slot, [x, y, z], [w, t, d], 0.001);
  for (const s of [-1, 1]) k.box(slot, [x + s * (w / 2 - t / 2), y, z], [t, h, d], 0.001);
  for (const s of [-1, 1]) k.box(slot, [x, y, z + s * (d / 2 - t / 2)], [w - 2 * t, h, t], 0.001);
}
export const bottle = (k, slot, at, h, r = 0.034) =>
  k.lathe(slot, at, [[0, 0], [r, 0], [r, h * 0.62], [r * 0.38, h * 0.8], [r * 0.36, h], [0, h]], { sides: 22 });

/** Рычаг петли: выдвигается вместе с дверцей и связывает её с корпусом; у закрытого предмета спрятан. */
export const hinge = (k, group, at, shift, build) => k.moves({ kind: "steps", inside: true, group, steps: [{ shift, from: 0.35, to: 1 }] }, at, build);
/** Направляющие ящика или корзины по бокам: w — ширина ящика, gap — просвет до стенки. */
export function runners(k, slot, [x, y, z], w, d, gap, h = 0.02) {
  for (const s of [-1, 1]) k.box(slot, [x + s * (w / 2 + gap / 2), y, z], [gap, h, d], 0.001);
}

/** Включение прибора: всё с group «run» работает вместе — ручка, барабан, пламя, вода. */
export const run = (motion) => ({ ...motion, group: "run" });
export const knob = (k, slot, at, r, { angle = 90, deep = 0.02 } = {}) => k.moves(run({ kind: "turn", axis: "z", angle: -angle }), at, () => {
  k.cyl(slot, [0, 0, 0], r, deep, { turn: [90, 0, 0], bevel: Math.min(0.003, r * 0.2), sides: 32 });
  k.box("dark", [0, r * 0.25, deep], [r * 0.12, r * 0.6, 0.0012], 0.0004);
});
/** Струя воды от точки вниз на h. */
export const stream = (k, [x, y, z], h, r = 0.006) => k.moves(run({ kind: "grow" }), [x, y, z], () => k.lathe("water", [0, -h, 0], [[r * 0.72, 0], [r * 0.8, h * 0.5], [r, h]], { sides: 16 }));
