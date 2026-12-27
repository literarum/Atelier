/** Подвесные и потолочные светильники. */
import { ellipse } from "../geometry.js";

const bulb = (k, at, r = 0.028) => k.ball("glow", at, [r, r * 1.15, r], { sides: 28, rows: 18 });
const TAU = Math.PI * 2;
const ring = (r, y, n = 72, rz = r) => ellipse(r, rz, n).map(([x, z]) => [x, y, z]);
/** Патрон: от цоколя лампы вверх до крепления, чтобы лампа не висела в воздухе. */
export const holder = (k, [x, y, z], top, r = 0.014) => k.cyl("metal", [x, y, z], r, top - y, { sides: 24 });
/** Абажур: оболочка с толщиной, открытая снизу. hold — высота трёх спиц, которыми он держится за стойку. */
export function shade(k, slot, y, low, high, h, { sides = 64, hold } = {}) {
  if (hold !== undefined) {
    const reach = low + ((high - low) * hold) / h - 0.0015;
    for (let i = 0; i < 3; i++) k.at([0, y + hold, 0], () => k.tube("metal", [[0, 0, 0], [reach, 0, 0]], 0.0018, { sides: 6 }), { ry: i * 120 + 30 });
  }
  k.lathe(slot, [0, y, 0], [[low, 0], [high, h], [high - 0.003, h], [low - 0.003, 0], [low, 0]], { sides });
  for (const [r, at] of [[low, 0], [high, h]])
    k.tube(slot, ring(r - 0.0015, y + at), 0.0028, { closed: true, sides: 8 });
}

/** Подвесы: y считается вниз от потолка, h — полная высота вместе с проводом. */
export function pendant(k, o, p) {
  const { w, d, h } = o;
  const r = w / 2;
  k.cyl("metal", [0, h - 0.025, 0], 0.055, 0.025, { bevel: 0.004 });
  const cord = (x, z, from) =>
    k.tube("cord", [[x, h - 0.02, z], [x, from, z]], 0.0022, { sides: 8 });
  switch (p.kind) {
    case "globe":
      cord(0, 0, 2 * r + 0.03);
      k.cyl("metal", [0, 2 * r - 0.012, 0], 0.022, 0.05);
      k.ball("glow", [0, r, 0], r * 0.995, { sides: 64, rows: 40 });
      break;
    case "cone":
    case "dome":
    case "bell": {
      const tall = Math.min(h * 0.6, { cone: r * 1.15, dome: r * 0.95, bell: r * 1.3 }[p.kind]);
      const profile = {
        cone: [[r, 0], [r * 0.16, tall]],
        dome: Array.from({ length: 13 }, (_, i) => {
          const a = (i / 12) * 1.5;
          return [Math.cos(a) * r, Math.sin(a) * tall];
        }),
        bell: [[r, 0], [r * 0.9, tall * 0.14], [r * 0.66, tall * 0.42], [r * 0.42, tall * 0.66], [r * 0.18, tall * 0.9], [r * 0.12, tall]],
      }[p.kind];
      k.lathe("main", [0, 0, 0], profile, { sides: 80 });
      k.lathe("inside", [0, 0, 0], profile.map(([a, b]) => [Math.max(0.004, a - 0.003), b - 0.001]).toReversed(), { sides: 80 });
      k.tube("main", ring(r - 0.0015, 0), 0.0022, { closed: true, sides: 8 });
      k.cyl("metal", [0, tall - 0.004, 0], 0.024, 0.055, { bevel: 0.006 });
      cord(0, 0, tall + 0.04);
      bulb(k, [0, tall * 0.42, 0], Math.min(0.035, r * 0.32));
      holder(k, [0, tall * 0.42 + Math.min(0.035, r * 0.32), 0], tall);
      break;
    }
    case "drum": {
      const tall = Math.min(h * 0.6, r * 0.9);
      shade(k, "shade", 0, r, r * 0.94, tall);
      k.cyl("glow", [0, 0.012, 0], r - 0.0045, 0.003, { sides: 64, bevel: 0.0005 });
      cord(0, 0, tall - 0.008);
      for (let i = 0; i < 3; i++)
        k.at(
          [0, tall - 0.006, 0],
          () =>
            k.tube("metal", [[0, 0, 0], [r * 0.942, 0, 0]], 0.002, { sides: 6 }),
          { ry: i * 120 },
        );
      break;
    }
    case "ring":
    case "rings": {
      const list =
        p.kind === "ring"
          ? [[r, 0, 0]]
          : [
              [r, 0, 4],
              [r * 0.72, 0.16, -7],
              [r * 0.46, 0.3, 9],
            ];
      for (const [q, y, tilt] of list)
        k.at(
          [0, y + 0.03, 0],
          () => {
            k.lathe("metal", [0, 0, 0], [[q - 0.014, 0], [q, 0], [q, 0.034], [q - 0.014, 0.034], [q - 0.014, 0]], { sides: 96 });
            k.lathe("glow", [0, -0.002, 0], [[q - 0.0125, 0], [q - 0.0015, 0], [q - 0.0015, 0.003], [q - 0.0125, 0.003]], { sides: 96 });
          },
          { rz: tilt },
        );
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU;
        k.tube("cord", [[Math.cos(a) * r * 0.97, 0.06, Math.sin(a) * r * 0.97], [0, h - 0.02, 0]], 0.0009, { sides: 5 });
      }
      break;
    }
    case "bar":
      k.box("metal", [0, 0.004, 0], [w, 0.045, Math.min(d, 0.05)], 0.004);
      k.box("glow", [0, 0, 0], [w - 0.012, 0.006, Math.min(d, 0.05) - 0.01], 0.001);
      for (const s of [-1, 1])
        k.tube("cord", [[s * w * 0.4, 0.045, 0], [s * w * 0.4, h - 0.02, 0]], 0.0011, { sides: 6 });
      k.box("metal", [0, h - 0.025, 0], [w * 0.84, 0.025, 0.05], 0.004);
      break;
    case "cluster": {
      const n = p.n ?? 5;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996;
        const q = Math.sqrt((i + 0.4) / n) * r * 0.76;
        const [x, z, y] = [Math.cos(a) * q, Math.sin(a) * q, (i % 3) * h * 0.13];
        const g = 0.075 + 0.02 * ((i * 7) % 3);
        k.ball("shadeglass", [x, y + g, z], g, { sides: 44, rows: 28 });
        bulb(k, [x, y + g, z], 0.022);
        holder(k, [x, y + g + 0.02, z], y + 2 * g, 0.011);
        k.cyl("metal", [x, y + 2 * g - 0.008, z], 0.017, 0.045);
        cord(x, z, y + 2 * g + 0.03);
      }
      k.cyl("metal", [0, h - 0.03, 0], r * 0.7, 0.03, { sides: 64 });
      break;
    }
    case "sputnik": {
      const c = h * 0.36;
      k.cyl("metal", [0, c, 0], 0.008, h - c);
      k.ball("metal", [0, c, 0], 0.045);
      const n = 16;
      for (let i = 0; i < n; i++) {
        const y = 1 - (2 * (i + 0.5)) / n;
        const a = i * 2.39996;
        const q = Math.sqrt(1 - y * y);
        const dir = [Math.cos(a) * q, y * 0.72, Math.sin(a) * q].map((v) => v * (r - 0.03));
        k.tube("metal", [[0, c, 0], [dir[0], c + dir[1], dir[2]]], 0.0042, { sides: 10 });
        bulb(k, [dir[0], c + dir[1], dir[2]], 0.03);
      }
      break;
    }
    case "candles": {
      const n = p.n ?? 8;
      const c = 0.1;
      k.lathe(
        "metal",
        [0, c - 0.08, 0],
        [
          [0, 0],
          [0.012, 0.01],
          [0.02, 0.03],
          [0.012, 0.05],
          [0.038, 0.09],
          [0.04, 0.12],
          [0.016, 0.17],
          [0.012, 0.3],
          [0.02, 0.33],
          [0.009, 0.36],
          [0.009, Math.max(0.37, h - c + 0.06)],
        ],
        { sides: 40 },
      );
      for (let i = 0; i < n; i++)
        k.at(
          [0, c, 0],
          () => {
            k.curve("metal", [[0.02, 0.03, 0], [r * 0.4, -0.05, 0], [r * 0.8, -0.02, 0], [r * 0.86, 0.06, 0]], 0.0068);
            k.lathe("metal", [r * 0.86, 0.055, 0], [[0, 0], [0.012, 0.002], [0.036, 0.014], [0.037, 0.018], [0.013, 0.012], [0.013, 0.02]], { sides: 32 });
            k.cyl("paper", [r * 0.86, 0.07, 0], 0.011, 0.075);
            k.lathe("glow", [r * 0.86, 0.145, 0], [[0, 0], [0.008, 0.002], [0.015, 0.018], [0.012, 0.036], [0.003, 0.058], [0, 0.06]], { sides: 24 });
            if (p.crystal) for (let j = 0; j < 4; j++) k.tube("metal", [[r * (0.3 + j * 0.15), -0.022, 0], [r * (0.3 + j * 0.15), -0.055 - 0.02 * (j % 2), 0]], 0.0008, { sides: 5 });
            if (p.crystal) for (let j = 0; j < 4; j++) k.ball("crystal", [r * (0.3 + j * 0.15), -0.06 - 0.02 * (j % 2), 0], [0.009, 0.016, 0.009], { sides: 8, rows: 4 });
          },
          { ry: (i * 360) / n },
        );
      break;
    }
    case "rattan":
    case "paper": {
      const tall = r * (p.kind === "paper" ? 1.9 : 1.25);
      if (p.kind === "paper") {
        k.ball("shade", [0, tall / 2, 0], [r, tall / 2, r], { from: 0.05, to: 0.95, sides: 72, rows: 40 });
        for (let i = 1; i < 14; i++) {
          const y = -1 + i / 7;
          k.tube("shade", ring(r * Math.sqrt(1 - y * y) + 0.0008, tall / 2 + (y * tall) / 2), 0.0011, { closed: true, sides: 5 });
        }
      } else {
        for (let i = 0; i < 44; i++)
          k.at(
            [0, 0, 0],
            () =>
              k.curve("main", [[r * 0.98, 0, 0], [r * 1.0, tall * 0.25, 0.02], [r * 0.72, tall * 0.7, 0.06], [0.05, tall, 0.02]], 0.0028, { steps: 8, sides: 7 }),
            { ry: i * (360 / 44) },
          );
        for (const [y, q] of [[0, 0.98], [0.1, 1.0], [0.25, 1.0], [0.42, 0.93], [0.58, 0.83], [0.75, 0.65], [0.9, 0.36]])
          k.tube("main", ring(r * q, y * tall), 0.0034, { closed: true, sides: 7 });
      }
      // Сверху плафон держит кольцо со спицами или плетёная розетка.
      if (p.kind === "paper") for (let i = 0; i < 3; i++) k.at([0, tall * 0.992, 0], () => k.tube("metal", [[0, 0, 0], [r * 0.165, 0, 0]], 0.0018, { sides: 6 }), { ry: i * 120 });
      else k.cyl("main", [0, tall - 0.004, 0], 0.058, 0.008, { sides: 40 });
      cord(0, 0, tall * 0.99);
      bulb(k, [0, tall * 0.5, 0], 0.036);
      holder(k, [0, tall * 0.5 + 0.036, 0], tall * 0.994);
      break;
    }
    default: {
      // трубка
      const tall = h * 0.4;
      k.cyl("main", [0, 0, 0], r, tall, { bevel: 0.002, sides: 48 });
      k.cyl("glow", [0, -0.001, 0], r * 0.8, 0.003, { sides: 40 });
      cord(0, 0, tall);
    }
  }
  k.light([0, Math.min(h * 0.25, 0.12), 0], { power: p.lm ?? 1100, kelvin: p.k ?? 3000, down: ["cone", "dome", "bell", "tube"].includes(p.kind) || !p.kind, spread: 75 });
}

export function ceilinglamp(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "spot") {
    k.lathe("main", [0, 0, 0], [[w * 0.36, h], [w * 0.36, 0.012], [w * 0.5, 0.003], [w * 0.5, 0], [w * 0.37, 0], [w * 0.33, 0.006], [w * 0.32, h * 0.6]], { sides: 56 });
    k.cyl("glow", [0, h * 0.35, 0], w * 0.32, 0.004, { sides: 40 });
  } else if (p.kind === "tube") {
    k.cyl("main", [0, 0.002, 0], w / 2, h - 0.002, { sides: 56 });
    k.cyl("glow", [0, 0, 0], w * 0.38, 0.003, { sides: 40 });
  } else if (p.kind === "panel") {
    k.box("main", [0, 0.006, 0], [w, h - 0.006, d], 0.003);
    k.box("glow", [0, 0, 0], [w - 0.024, 0.008, d - 0.024], 0.0015);
  } else if (p.kind === "strip") {
    k.box("main", [0, 0.002, 0], [w, h, d], 0.001);
    k.box("glow", [0, 0, 0], [w - 0.006, h * 0.6, d - 0.006], 0.002);
  } else if (p.kind === "track") {
    k.box("main", [0, h - 0.02, 0], [w, 0.02, 0.034], 0.002);
    const n = p.n ?? 4;
    for (let i = 0; i < n; i++)
      k.at([-w / 2 + (w * (i + 0.5)) / n, h - 0.05, 0], () => {
        k.cyl("main", [0, 0, 0], 0.009, 0.034);
        k.at(
          [0, 0, 0],
          () => {
            k.cyl("main", [0, -0.1, 0], 0.029, 0.12, { bevel: 0.004 });
            k.cyl("glow", [0, -0.101, 0], 0.0225, 0.003);
          },
          { rx: i % 2 ? 24 : -20, rz: i % 3 ? 8 : -8 },
        );
      });
  } else {
    const slot = p.kind === "wood" ? "legs" : "main";
    k.lathe(slot, [0, 0.012, 0], [[0, 0], [w / 2 - 0.004, 0], [w / 2, 0.004], [w / 2, h - 0.012], [0, h - 0.012]], { sides: 88, sz: d / w });
    k.lathe("glow", [0, 0, 0], [[0, 0], [w * 0.38, 0.001], [w * 0.455, 0.008], [w * 0.472, 0.02], [w * 0.472, 0.03]], { sides: 88, sz: d / w });
  }
  k.light([0, -0.03, 0], { power: p.lm ?? (p.kind === "spot" || p.kind === "tube" ? 520 : 2200), kelvin: p.k ?? 3000, down: true, spread: p.kind === "spot" || p.kind === "tube" ? 34 : 80 });
}
