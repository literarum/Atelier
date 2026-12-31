/** Складная мебель: столик, табурет и стул. Открытое положение — сложенное: ножки сходятся в одну плоскость. */
import { ellipse, roundedRect } from "../geometry.js";

const DEGREE = 180 / Math.PI;
const GROUP = "foldup";
export const steps = (list) => ({ kind: "steps", group: GROUP, steps: list });

/** Две рамы крест-накрест на общей оси и столешница либо сиденье, которое ложится вдоль них. */
export function crossed(k, { w, d, h }, { t = 0.022, round, slot = "main" } = {}) {
  const [high, reach] = [h - t, d * 0.36];
  const long = Math.hypot(2 * reach, high);
  const lean = Math.atan2(2 * reach, high) * DEGREE;
  const up = (long - high) / 2;
  for (const s of [-1, 1]) {
    const half = w * (round ? 0.3 : 0.42) - (s > 0 ? 0.02 : 0);
    k.moves(steps([{ shift: [0, up, 0], axis: "x", angle: -s * lean, at: [0, high / 2, 0] }]), [0, 0, 0], () =>
      k.at([0, high / 2, 0], () => {
        for (const x of [-1, 1]) k.box("legs", [x * half, 0.004 - long / 2, 0], [0.018, long - 0.006, 0.022], 0.003, { grain: "y" });
        for (const y of [-0.38, 0.4]) k.box("legs", [0, y * long, s * 0.006], [2 * half, 0.02, 0.01], 0.002, { grain: "x" });
      }, { rx: s * lean }));
  }
  for (const s of [-1, 1]) k.cyl("metal", [s * w * (round ? 0.3 : 0.42) - 0.014, high / 2, 0], 0.004, 0.028, { turn: [0, 0, -90], sides: 16 });
  k.moves(steps([{ shift: [0, long - high, reach + 0.012], axis: "x", angle: 90, at: [0, high, -reach] }]), [0, 0, 0], () =>
    k.slab(slot, [0, high, 0], round ? ellipse(w / 2, d / 2, 72) : roundedRect(w, d, 0.02), t, { r: 0.006, steps: 4 }));
}

/** Стул: передняя рама переходит в спинку, задняя складывается к ней вместе с сиденьем, и стул встаёт прямо. */
export function foldingChair(k, { w, d, h }, seat) {
  const [foot, back] = [d / 2 - 0.03, -d / 2 + 0.03];
  const front = d / 2 - 0.08;
  const tilt = [(foot + d / 2 - 0.02) / (h - 0.008), (front - back) / (seat - 0.018)];
  const [a, b] = tilt.map((v) => Math.atan(v));
  const cross = (foot - back) / (tilt[0] + tilt[1]);
  const at = [0, 0.008 + cross, foot - cross * tilt[0]];
  // Задняя рама от оси до пола длиннее передней: в сложенном виде стул стоит на ней.
  const [rear, fore] = [cross / Math.cos(b), cross / Math.cos(a)];
  const upright = { shift: [0, Math.max(0, rear - fore), 0], axis: "x", angle: a * DEGREE, at: [0, 0.008, foot] };
  const [y, z] = [seat - 0.01 - at[1], front - at[2]];
  const [c, s] = [Math.cos(-a - b), Math.sin(-a - b)];
  k.moves(steps([upright]), [0, 0, 0], () => {
    for (const x of [-1, 1]) k.tube("legs", [[x * (w / 2 - 0.02), 0.008, foot], [x * (w / 2 - 0.02), h, -d / 2 + 0.02]], 0.0105);
    for (const x of [-1, 1]) k.cyl("metal", [x * (w / 2 - 0.0325) - 0.013, at[1], at[2]], 0.004, 0.026, { turn: [0, 0, -90], sides: 16 });
    k.at([0, h - 0.22, -d / 2 + 0.105], () => k.cushion("main", [0, 0, 0], [w - 0.05, 0.2, 0.03], { r: 0.014, puff: [0, 0, 0.008] }), { rx: -24 });
  });
  k.moves(steps([upright, { axis: "x", angle: -(a + b) * DEGREE, at }]), [0, 0, 0], () => {
    for (const x of [-1, 1]) k.tube("legs", [[x * (w / 2 - 0.045), 0.008, back], [x * (w / 2 - 0.045), seat - 0.01, front]], 0.0105);
  });
  k.moves(steps([upright, { shift: [0, y * c - z * s - y, y * s + z * c - z], axis: "x", angle: -90 - a * DEGREE, at: [0, seat - 0.02, front] }]), [0, 0, 0], () =>
    k.cushion("main", [0, seat - 0.02, 0.02], [w - 0.08, 0.04, d - 0.12], { r: 0.018, puff: [0.002, 0.008, 0.002] }));
}
