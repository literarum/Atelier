/** Торшеры, настольные лампы, бра и гирлянды. */
import { ellipse } from "../geometry.js";
import { holder, shade } from "./lights.js";

const bulb = (k, at, r = 0.028) => k.ball("glow", at, [r, r * 1.15, r], { sides: 28, rows: 18 });
const TAU = Math.PI * 2;
const ring = (r, y, n = 72, rz = r) => ellipse(r, rz, n).map(([x, z]) => [x, y, z]);

export function floorlamp(k, o, p) {
  const { w, h } = o;
  const r = w / 2;
  const foot = (q = Math.min(0.14, r * 0.8), x = 0) =>
    k.lathe("metal", [x, 0, 0], [[0, 0], [q, 0], [q + 0.002, 0.004], [q, 0.014], [0.02, 0.019], [0.012, 0.03]], { sides: 64 });
  let at = [0, h - 0.18, 0];
  switch (p.kind) {
    case "tripod":
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + 0.5;
        k.tube("legs", [[Math.cos(a) * r * 0.96, 0, Math.sin(a) * r * 0.96], [Math.cos(a) * 0.02, h * 0.74, Math.sin(a) * 0.02]], (t) => 0.0125 + 0.004 * t, { sides: 18 });
      }
      k.cyl("metal", [0, h * 0.72, 0], 0.04, 0.03);
      k.cyl("metal", [0, h * 0.72, 0], 0.009, h * 0.13);
      shade(k, "shade", h * 0.75, r * 0.82, r * 0.68, h * 0.25, { hold: h * 0.06 });
      bulb(k, [0, h * 0.85 + 0.03, 0], 0.03);
      break;
    case "arc":
      k.box("base", [-w / 2 + 0.17, 0, 0], [0.34, 0.07, 0.26], 0.006);
      k.curve("metal", [[-w / 2 + 0.12, 0.06, 0], [-w / 2 + 0.1, h * 0.5, 0], [-w * 0.24, h * 0.9, 0], [w * 0.1, h * 0.98, 0], [w / 2 - 0.18, h * 0.72 + 0.155, 0]], 0.012, { steps: 16 });
      k.cyl("metal", [w / 2 - 0.18, h * 0.72 + 0.15, 0], 0.024, 0.045, { bevel: 0.006 });
      k.at([w / 2 - 0.18, h * 0.72, 0], () => {
        k.ball("metal", [0, 0, 0], [0.18, 0.16, 0.18], { from: 0.5, to: 1, sides: 56 });
        bulb(k, [0, 0.05, 0], 0.045);
        holder(k, [0, 0.09, 0], 0.158, 0.02);
      });
      at = [w / 2 - 0.18, h * 0.7, 0];
      break;
    case "reading":
      foot();
      k.cyl("metal", [0, 0.02, 0], 0.0085, h - 0.12);
      k.pipe("metal", [[0, h - 0.11, 0], [0, h - 0.02, 0], [r * 0.8, h - 0.08, 0]], 0.0075, 0.05);
      k.at(
        [r * 0.8, h - 0.08, 0],
        () => {
          k.lathe("metal", [0, -0.12, 0], [[0.058, 0], [0.05, 0.05], [0.024, 0.1], [0.016, 0.13]], { sides: 44 });
          bulb(k, [0, -0.09, 0], 0.024);
          holder(k, [0, -0.066, 0], 0.005, 0.012);
        },
        { rz: 18 },
      );
      at = [r * 0.8, h - 0.22, 0];
      break;
    case "column":
      k.box("metal", [0, 0, 0], [w, 0.025, w], 0.004);
      k.box("glow", [0, 0.025, 0], [w * 0.7, h - 0.05, w * 0.7], 0.012, { steps: 4 });
      k.box("metal", [0, h - 0.025, 0], [w, 0.025, w], 0.004);
      at = [0, h * 0.6, 0];
      break;
    case "globe":
      foot();
      k.cyl("metal", [0, 0.02, 0], 0.0085, h - 2 * r * 0.75 - 0.01);
      k.ball("glow", [0, h - r * 0.75, 0], r * 0.75, { sides: 56, rows: 36 });
      break;
    default:
      foot();
      k.cyl("metal", [0, 0.02, 0], 0.0095, h - 0.18);
      shade(k, "shade", h - 0.27, r, r * 0.78, 0.27, { hold: 0.1 });
      bulb(k, [0, h - 0.13, 0], 0.03);
  }
  k.light(at, { power: p.lm ?? 750, kelvin: p.k ?? 2700 });
}

export function tablelamp(k, o, p) {
  const { w, h } = o;
  const r = w / 2;
  let at = [0, h * 0.72, 0];
  if (p.kind === "desk") {
    k.lathe("main", [-r * 0.4, 0, 0], [[0, 0], [0.08, 0], [0.082, 0.004], [0.078, 0.018], [0, 0.022]], { sides: 56 });
    const joint = [[-r * 0.4, 0.03, 0], [-r * 0.75, h * 0.52, 0], [r * 0.12, h * 0.94, 0]];
    for (const z of [-0.011, 0.011])
      k.tube("metal", joint.map(([x, y]) => [x, y, z]), 0.0042, { sides: 10 });
    for (const q of joint) k.cyl("metal", [q[0], q[1], -0.018], 0.012, 0.036, { turn: [90, 0, 0] });
    k.at(
      [r * 0.2, h * 0.9, 0],
      () => {
        k.lathe("main", [0, -0.1, 0], [[0.075, 0], [0.066, 0.03], [0.034, 0.08], [0.02, 0.11], [0.02, 0.135], [0, 0.137]], { sides: 56 });
        bulb(k, [0, -0.075, 0], 0.028);
        holder(k, [0, -0.046, 0], 0.03, 0.013);
      },
      { rz: 28 },
    );
    at = [r * 0.35, h * 0.72, 0];
  } else if (p.kind === "mushroom") {
    k.lathe("main", [0, 0, 0], [[0, 0], [r * 0.56, 0], [r * 0.56, 0.01], [r * 0.34, h * 0.18], [r * 0.24, h * 0.5], [r * 0.3, h * 0.62]], { sides: 64 });
    k.ball("shade", [0, h * 0.55, 0], [r, h * 0.45, r], { from: 0.5, to: 1, sides: 72, rows: 20 });
    k.cyl("glow", [0, h * 0.552, 0], r * 0.97, 0.004, { sides: 64 });
  } else if (p.kind === "globe") {
    k.lathe("metal", [0, 0, 0], [[0, 0], [r * 0.6, 0], [r * 0.6, 0.008], [r * 0.3, 0.02], [r * 0.28, h - 2 * r * 0.92]], { sides: 56 });
    k.ball("glow", [0, h - r * 0.96, 0], r * 0.96, { sides: 60, rows: 38 });
  } else {
    const body =
      p.kind === "ceramic"
        ? [
            [0, 0],
            [r * 0.4, 0],
            [r * 0.42, 0.006],
            [r * 0.6, h * 0.16],
            [r * 0.62, h * 0.26],
            [r * 0.42, h * 0.42],
            [r * 0.14, h * 0.5],
            [r * 0.12, h * 0.55],
          ]
        : [
            [0, 0],
            [r * 0.46, 0],
            [r * 0.46, 0.008],
            [0.03, 0.016],
            [0.012, 0.03],
            [0.012, h * 0.55],
          ];
    k.lathe(p.kind === "ceramic" ? "main" : "metal", [0, 0, 0], body, { sides: 60, smooth: p.kind === "ceramic" ? 6 : 0 });
    k.cyl("metal", [0, h * 0.54, 0], 0.008, h * 0.18 - 0.026);
    shade(k, "shade", h * 0.54, r, r * 0.72, h * 0.45, { hold: h * 0.05 });
    bulb(k, [0, h * 0.72, 0], 0.026);
  }
  k.light(at, { power: p.lm ?? 420, kelvin: p.k ?? 2700 });
}

/** Бра: стена — со стороны −z. */
export function sconce(k, o, p) {
  const { w, d, h } = o;
  const z = -d / 2;
  let at = [0, h * 0.6, d * 0.2];
  if (p.kind === "updown") {
    k.cyl("main", [0, 0, 0.0], Math.min(w, d) * 0.42, h, { sides: 56 });
    for (const y of [-0.001, h - 0.002]) k.cyl("glow", [0, y, 0], Math.min(w, d) * 0.33, 0.003, { sides: 40 });
    k.box("main", [0, h * 0.35, z + d * 0.12], [w * 0.5, h * 0.3, d * 0.24], 0.004);
  } else if (p.kind === "globe") {
    k.cyl("metal", [0, h * 0.4, z], 0.05, 0.016, { turn: [90, 0, 0] });
    k.pipe("metal", [[0, h * 0.4, z], [0, h * 0.4, 0.01], [0, h * 0.5, 0.01]], 0.0068, 0.03);
    k.ball("glow", [0, h - w * 0.44, 0.01], w * 0.44, { sides: 52, rows: 34 });
  } else if (p.kind === "bar") {
    k.box("metal", [0, h * 0.3, z + 0.012], [0.12, h * 0.4, 0.024], 0.004);
    k.box("metal", [0, h * 0.42, 0.005], [0.03, 0.014, d * 0.6], 0.003);
    k.box("metal", [0, h * 0.34, d / 2 - 0.02], [w, 0.03, 0.03], 0.004);
    k.box("glow", [0, h * 0.34 - 0.003, d / 2 - 0.02], [w - 0.014, 0.008, 0.022], 0.002);
  } else if (p.kind === "swing") {
    k.box("metal", [0, h * 0.2, z + 0.012], [0.07, 0.2, 0.024], 0.006);
    k.pipe("metal", [[0, h * 0.42, z + 0.02], [w * 0.2, h * 0.42, -d * 0.05], [0, h * 0.42, d * 0.24]], 0.0062, 0.02);
    k.at([0, h * 0.3, d * 0.26], () => {
      shade(k, "shade", 0, w * 0.4, w * 0.28, h * 0.6, { hold: h * 0.12 });
      bulb(k, [0, h * 0.24, 0], 0.024);
      holder(k, [0, h * 0.115, 0], h * 0.24 - 0.024, 0.009);
    });
  } else {
    k.lathe("metal", [0, h * 0.36, z], [[0, 0], [0.05, 0], [0.05, 0.008], [0.014, 0.018], [0.01, 0.03]], { turn: [90, 0, 0], sides: 44 });
    k.pipe("metal", [[0, h * 0.36, z + 0.02], [0, h * 0.36, 0.01], [0, h * 0.52, 0.01]], 0.0066, 0.035);
    k.at([0, h * 0.42, 0.01], () => {
      shade(k, "shade", 0, Math.min(w, d) * 0.48, Math.min(w, d) * 0.34, h * 0.56, { hold: h * 0.1 });
      bulb(k, [0, h * 0.26, 0], 0.024);
      holder(k, [0, h * 0.095, 0], h * 0.26 - 0.024, 0.009);
    });
  }
  k.light(at, { power: p.lm ?? 400, kelvin: p.k ?? 2700 });
}

/** Гирлянда ламп по длине предмета. */
export function garland(k, o, p) {
  const n = Math.max(4, Math.round(o.w / 0.18));
  const y = (t) => o.h * (0.2 + 0.8 * (2 * t - 1) ** 2);
  k.tube("cord", Array.from({ length: n * 3 + 1 }, (_, i) => [-o.w / 2 + (o.w * i) / (n * 3), y(i / (n * 3)), 0]), 0.0024, { sides: 7 });
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    k.cyl("dark", [-o.w / 2 + o.w * t, y(t) - 0.03, 0], 0.0095, 0.03);
    bulb(k, [-o.w / 2 + o.w * t, y(t) - 0.052, 0], 0.022);
  }
  k.light([0, 0, 0], { power: p.lm ?? 260, kelvin: p.k ?? 2400 });
}
