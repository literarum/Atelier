/** Торшеры. */
import { bulb, cordset, finial, holder, ring, shade, socket } from "./lampparts.js";

const TAU = Math.PI * 2;
const SHADES = { drum: [0.98, 0.98], empire: [1, 0.78], cone: [1, 0.5], coolie: [1, 0.26] };
/** Чугунный блин с войлоком снизу и гайкой стойки. */
const foot = (k, r, x = 0) => {
  k.lathe("metal", [x, 0.002, 0], [[0, 0], [r, 0], [r + 0.002, 0.004], [r, 0.013], [r * 0.9, 0.016], [0.022, 0.019], [0.018, 0.03], [0.0125, 0.034]], { sides: 72 });
  k.cyl("dark", [x, 0, 0], r * 0.94, 0.003, { sides: 56 });
};
/** Стойка из трубок: на стыках видны муфты. */
const pole = (k, h, r = 0.0095, x = 0) => {
  k.cyl("metal", [x, 0.02, 0], r, h - 0.02, { sides: 28 });
  for (const t of [0.36, 0.7]) k.cyl("metal", [x, h * t, 0], r + 0.0022, 0.014, { sides: 28, bevel: 0.002 });
};
function dressed(k, r, h, tall, p) {
  const [low, high] = (SHADES[p.shape] ?? SHADES.empire).map((v) => v * r);
  const y = h - tall * 0.44;
  socket(k, [0, y, 0], 0.03, h - tall - 0.01);
  bulb(k, [0, y, 0], 0.03, { up: true, type: p.bulb });
  const [a, b] = [h - tall, h - 0.014];
  for (const s of [-1, 1]) k.curve("metal", [[s * 0.018, a, 0], [s * 0.054, a + (b - a) * 0.3, 0], [s * 0.052, a + (b - a) * 0.66, 0], [0, b, 0]], 0.0019, { sides: 7 });
  shade(k, "shade", h - tall, low, high, tall - 0.002, { hold: tall - 0.014, skin: p.skin });
  finial(k, b);
}
const KINDS = {
  tripod(k, { r, h }, p) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      const [x, z] = [Math.cos(a), Math.sin(a)];
      k.tube("legs", [[x * r * 0.96, 0.006, z * r * 0.96], [x * 0.03, h * 0.72, z * 0.03]], (t) => 0.0125 + 0.004 * t, { sides: 18 });
      k.cyl("dark", [x * r * 0.96, 0, z * r * 0.96], 0.0125, 0.008, { sides: 20 });
      // Барашек, который зажимает ножку в головке штатива.
      k.at([x * 0.04, h * 0.7, z * 0.04], () => k.box("metal", [0, 0, 0.012], [0.026, 0.009, 0.004], 0.002), { ry: 90 - (a * 180) / Math.PI });
    }
    k.lathe("metal", [0, h * 0.685, 0], [[0, 0], [0.034, 0.002], [0.042, 0.016], [0.042, 0.034], [0.02, 0.044], [0.01, 0.05], [0.01, h * 0.06]], { sides: 40 });
    dressed(k, r * 0.86, h, h * 0.265, p);
  },
  arc(k, { w, h }) {
    const x = w / 2 - 0.18;
    k.box("base", [-w / 2 + 0.17, 0, 0], [0.34, 0.07, 0.26], 0.006);
    k.lathe("metal", [-w / 2 + 0.12, 0.069, 0], [[0.026, 0], [0.024, 0.012], [0.014, 0.02], [0.0135, 0.09]], { sides: 32 });
    k.curve("metal", [[-w / 2 + 0.12, 0.06, 0], [-w / 2 + 0.1, h * 0.5, 0], [-w * 0.24, h * 0.9, 0], [w * 0.1, h * 0.98, 0], [x, h * 0.72 + 0.155, 0]], 0.012, { steps: 16 });
    k.cyl("metal", [x, h * 0.72 + 0.15, 0], 0.024, 0.045, { bevel: 0.006 });
    k.at([x, h * 0.72, 0], () => {
      k.ball("metal", [0, 0, 0], [0.18, 0.16, 0.18], { from: 0.5, to: 1, sides: 56 });
      k.ball("inside", [0, 0, 0], [0.177, 0.157, 0.177], { from: 0.5, to: 1, sides: 56 });
      k.tube("metal", ring(0.1785, 0), 0.0024, { closed: true, sides: 8 });
      bulb(k, [0, 0.045, 0], 0.042, { type: "globe" });
      holder(k, [0, 0.11, 0], 0.158, 0.022);
    });
    return [x, h * 0.7, 0];
  },
  reading(k, { r, h }) {
    foot(k, Math.min(0.14, r * 0.8));
    pole(k, h - 0.1, 0.0085);
    k.pipe("metal", [[0, h - 0.11, 0], [0, h - 0.02, 0], [r * 0.8, h - 0.08, 0]], 0.0075, 0.05);
    k.cyl("metal", [r * 0.8, h - 0.08, -0.016], 0.012, 0.032, { turn: [90, 0, 0], sides: 24 });
    k.at([r * 0.8, h - 0.08, 0], () => {
      k.lathe("metal", [0, -0.12, 0], [[0.058, 0], [0.055, 0.02], [0.046, 0.055], [0.024, 0.1], [0.016, 0.13], [0, 0.131]], { sides: 44, smooth: 2 });
      k.lathe("inside", [0, -0.12, 0], [[0.022, 0.099], [0.0445, 0.054], [0.0535, 0.02], [0.0565, 0.0005]], { sides: 44 });
      bulb(k, [0, -0.09, 0], 0.024, { type: "reflector" });
      holder(k, [0, -0.052, 0], 0.005, 0.0125);
    }, { rz: 18 });
    return [r * 0.8, h - 0.22, 0];
  },
  column(k, { w, h }) {
    k.box("metal", [0, 0, 0], [w, 0.025, w], 0.004);
    k.box("glow", [0, 0.025, 0], [w * 0.7, h - 0.05, w * 0.7], 0.012, { steps: 4 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("legs", [x * (w / 2 - 0.012), 0.025, z * (w / 2 - 0.012)], [0.018, h - 0.05, 0.018], 0.002, { grain: "y" });
    k.box("metal", [0, h - 0.025, 0], [w, 0.025, w], 0.004);
    return [0, h * 0.6, 0];
  },
  globe(k, { r, h }) {
    const q = r * 0.75;
    foot(k, Math.min(0.14, r * 0.8));
    pole(k, h - 2 * q + 0.004, 0.0085);
    k.lathe("metal", [0, h - 2 * q - 0.014, 0], [[0.009, 0], [q * 0.36, 0.012], [q * 0.4, 0.03], [q * 0.36, 0.032]], { sides: 40 });
    k.ball("glow", [0, h - q, 0], q, { sides: 56, rows: 36 });
    return [0, h - q, 0];
  },
  /** Светодиодная линия в углу: свет идёт на стену. */
  corner(k, { h }) {
    k.box("metal", [0, 0, 0], [0.2, 0.014, 0.2], 0.004);
    k.box("metal", [0, 0.012, 0.004], [0.022, h - 0.012, 0.02], 0.003, { grain: "y" });
    k.box("glow", [0, 0.03, -0.008], [0.014, h - 0.05, 0.006], 0.001);
    return [0, h * 0.55, -0.08];
  },
  /** Чаша светит в потолок, сбоку — лампа для чтения. */
  uplight(k, { r, h }) {
    foot(k, Math.min(0.15, r * 0.8));
    pole(k, h - 0.06);
    k.lathe("main", [0, h - 0.075, 0], [[0.012, 0], [r * 0.5, 0.02], [r * 0.9, 0.055], [r, 0.075], [r - 0.004, 0.075], [r * 0.88, 0.058], [r * 0.48, 0.026], [0, 0.02]], { sides: 72 });
    k.cyl("glow", [0, h - 0.042, 0], r * 0.6, 0.004, { sides: 56 });
    k.curve("metal", [[0, h * 0.66, 0], [r * 0.35, h * 0.71, 0], [r * 0.7, h * 0.7, 0], [r * 0.82, h * 0.645, 0]], (t) => 0.0052 + 0.0006 * Math.sin(t * 380), { steps: 40, sides: 12 });
    k.at([r * 0.83, h * 0.645, 0], () => {
      k.lathe("main", [0, -0.085, 0], [[0.04, 0], [0.036, 0.03], [0.017, 0.065], [0.012, 0.088], [0, 0.089]], { sides: 40, smooth: 2 });
      k.cyl("glow", [0, -0.078, 0], 0.036, 0.003, { sides: 36 });
    }, { rz: 14 });
    return [0, h + 0.05, 0];
  },
  /** Столик со стойкой: полка и лампа одним предметом. */
  shelf(k, { w, h, r }, p) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("legs", [x * (w / 2 - 0.013), 0, z * (w / 2 - 0.013)], [0.022, h - 0.02, 0.022], 0.002, { grain: "y" });
    for (const y of [0.12, 0.45, 0.78]) k.box("legs", [0, y, 0], [w - 0.028, 0.014, w - 0.028], 0.002, { grain: "x" });
    const tall = h - 0.95;
    shade(k, "shade", h - tall, r * 0.98, r * 0.98, tall - 0.022, { skin: "square" });
    k.box("legs", [0, h - 0.02, 0], [w, 0.02, w], 0.002, { grain: "x" });
    bulb(k, [0, h - tall * 0.62, 0], 0.03, { type: p.bulb });
    holder(k, [0, h - tall * 0.62 + 0.048, 0], h - 0.018, 0.014);
  },
};
export function floorlamp(k, o, p) {
  const r = o.w / 2;
  let at = KINDS[p.kind]?.(k, { ...o, r }, p);
  if (!KINDS[p.kind]) {
    foot(k, Math.min(0.14, r * 0.8));
    pole(k, o.h - 0.26);
    dressed(k, r, o.h, 0.27, p);
  }
  at ??= [0, o.h - 0.18, 0];
  if (!p.nocord && p.kind !== "arc") cordset(k, -Math.min(0.13, r * 0.7), Math.min(0.32, r + 0.14), { floor: true });
  k.light(at, { power: p.lm ?? 750, kelvin: p.k ?? 2700 });
}
