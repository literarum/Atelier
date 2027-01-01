/** Мойки, вешалки, обувницы и детские игрушки. */
import { plate } from "../plate.js";
import { ellipse, roundedRect } from "../geometry.js";
import { faucet } from "./bath.js";
import { fill } from "./stuff.js";

const TAU = Math.PI * 2;

/** Чаша врезной мойки со столешницей или без. */
export function sink(k, o, p) {
  const { w, d, h } = o;
  const y = h;
  const bowls =
    p.n === 2
      ? [
          [-0.24, 0.42],
          [0.24, 0.42],
        ]
      : p.wing
        ? [[-0.2, 0.5]]
        : [[0, 0.86]];
  const round = p.round;
  const deep = p.deep ?? 0.18;
  const outline = round ? ellipse(w / 2, d / 2, 72) : roundedRect(w, d, 0.02);
  const power = round ? 2 : 6;
  const oval = (a, b, t) => [Math.cos(t), Math.sin(t)].map((q, i) => Math.sign(q) * Math.abs(q) ** (2 / power) * (i ? b : a));
  const mouths = bowls.map(([cx, share]) =>
    Array.from({ length: 72 }, (_, i) => oval((w * share) / 2, (d * 0.76) / 2, (i / 72) * TAU)).map(([x, z]) => [x + cx * w, z + d * 0.06]));
  k.add("rim", plate(outline, mouths, 0.0022, 0.0008), [0, y - 0.0015, 0]);
  for (const [cx, share] of bowls) {
    const [a, b] = [(w * share) / 2, (d * 0.76) / 2];
    k.sheet(
      "main",
      [cx * w, y + 0.001, d * 0.06],
      (u, v) => {
        const t = v * TAU;
        const wall = u < 0.12 ? 0 : u < 0.7 ? (u - 0.12) / 0.58 : 1;
        const floor = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
        const q = (1 - 0.06 * wall) * floor;
        const [px, pz] = oval(a, b, t);
        return [px * q, -deep * wall ** 0.9 - 0.006 * (1 - floor) - 0.0008, pz * q];
      },
      30,
      72,
      [0.6, 1.6],
    );
    k.cyl("metal", [cx * w, y - deep - 0.004, d * 0.06], 0.042, 0.004);
    k.cyl("dark", [cx * w, y - deep - 0.0005, d * 0.06], 0.026, 0.001);
  }
  if (p.wing && p.n !== 2) for (let i = 0; i < 8; i++) k.box("rim", [w * (0.13 + i * 0.044), y + 0.0004, 0.02], [0.005, 0.003, d * 0.66], 0.0014);
  if (p.tap !== false) k.at([bowls.length > 1 ? 0 : bowls[0][0] * w, y, -d / 2 + 0.055], () => faucet(k, { w: 0.05, d: 0.24, h: 0.36 }, { kind: p.tap ?? "arc", fall: deep }));
}

/** Крючок вешалки: начало — на планке, наружу +z. */
const HOOKS = {
  double(k) {
    k.cyl("metal", [0, 0.012, 0], 0.013, 0.004, { turn: [90, 0, 0], sides: 32 });
    k.pipe("metal", [[0, 0.03, 0], [0, 0.03, 0.045], [0, 0.055, 0.06]], 0.0058, 0.02); k.ball("metal", [0, 0.055, 0.06], 0.009);
    k.pipe("metal", [[0, 0, 0], [0, -0.025, 0.02], [0, -0.012, 0.045]], 0.005, 0.015); k.ball("metal", [0, -0.012, 0.045], 0.0068);
  },
  single(k) { k.cyl("metal", [0, 0.01, 0], 0.013, 0.004, { turn: [90, 0, 0], sides: 32 }); k.pipe("metal", [[0, 0.01, 0], [0, -0.012, 0.022], [0, 0, 0.044], [0, 0.018, 0.048]], 0.0055, 0.014); k.ball("metal",
    [0, 0.018, 0.048], 0.0075); },
  ball(k) { k.lathe("metal", [0, 0.01, 0], [[0, 0], [0.014, 0], [0.014, 0.004], [0.0065, 0.008], [0.0055, 0.03], [0.012, 0.036], [0.0185, 0.05], [0.012, 0.064], [0, 0.067]], { turn: [90, 0, 0], sides: 44 }); },
  flat(k) { k.box("metal", [0, -0.03, 0.0015], [0.022, 0.07, 0.003], 0.0012); k.at([0, -0.03, 0.003], () => k.box("metal", [0, 0, 0.02], [0.022, 0.003, 0.04], 0.0012)); k.box("metal", [0, -0.03, 0.0385], [0.022,
    0.026, 0.003], 0.0012); for (const y of [0.026, 0.004]) k.cyl("steel", [0, y, 0.003], 0.003, 0.0012, { turn: [90, 0, 0], sides: 18 }); },
  peg(k) { k.at([0, 0.01, 0], () => k.lathe("legs", [0, 0, 0], [[0, 0], [0.0115, 0], [0.0095, 0.02], [0.0095, 0.05], [0.0135, 0.06], [0.0125, 0.068], [0, 0.071]], { turn: [90, 0, 0], sides: 36 }), { rx: -12 }); },
  /** Откидной: рычаг утоплен в планку, наружу ложится по нажатию. */
  fold(k) { k.box("dark", [0, -0.026, -0.001], [0.022, 0.07, 0.002], 0.0008); k.moves({ kind: "turn", axis: "x", angle: -78 }, [0, -0.024, 0.002], () => k.box("metal", [0, 0, 0], [0.018, 0.064, 0.005], 0.0018)); },
};
function coatrackWall(k, { p, w, d, h }) {
  k.box("main", [0, 0, -d / 2 + 0.01], [w, h, 0.02], 0.003, { grain: "x" });
  const n = p.n ?? Math.max(3, Math.round(w / 0.16));
  const lines = p.rows ?? 1;
  for (let q = 0; q < lines; q++) for (let i = 0; i < n; i++) k.at([-w / 2 + (w * (i + 0.5)) / n, h * ((q + 0.5) / lines) - 0.012, -d / 2 + 0.02], () => HOOKS[p.hook ?? "double"](k));
  if (p.clothes) for (let i = 0; i < Math.min(3, n); i++) k.at([-w / 2 + (w * (i * Math.max(1, Math.floor(n / 3)) + 0.5)) / n, h * 0.5 - 0.01, -d / 2 + 0.07], () => {
    // Пальто на петле: плечи собраны у крючка, полы расходятся складками.
    const long = [0.95, 0.72, 0.84][i];
    k.sheet(["accent", "main2", "accent2"][i], [0, 0, 0], (u, v) => { const a = v * TAU; const q = 0.03 + 0.15 * Math.min(1, u * 3.2) ** 0.7; return [Math.sin(a) * q * (1 + 0.1 * u),
      -u * long + 0.02 * Math.cos(a) * (1 - u), Math.max(-0.045, Math.cos(a) * (0.02 + 0.06 * Math.min(1, u * 2))) + 0.007 * Math.sin(a * 8 + i) * Math.min(1, u * 3)]; }, 28, 64, [long, 0.9]);
    for (const s of [-1, 1]) k.curve(["accent", "main2", "accent2"][i], [[s * 0.1, -0.12, 0.01], [s * 0.175, -0.3, 0.02], [s * 0.17, -0.62, 0.03]], (t) => 0.045 - 0.008 * t, { sides: 22 });
  });
  if (p.shelf) { k.box("main", [0, h, 0], [w, 0.02, d], 0.002, { grain: "x" }); for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.009), h * 0.2, 0], [0.018, h * 0.8, d], 0.003, { grain: "z" }); }
  if (p.bar) { k.tube("metal", [[-w / 2 + 0.018, h * 0.5, d * 0.1], [w / 2 - 0.018, h * 0.5, d * 0.1]], 0.0115); for (const s of [-1, 1]) k.cyl("metal", [s > 0 ? w / 2 - 0.028 : -w / 2 + 0.018, h * 0.5,
    d * 0.1], 0.02, 0.01, { turn: [0, 0, -90], sides: 32 }); }
  // Без полки штангу держат не боковины, а два выноса от планки.
  if (p.bar && !p.shelf) for (const s of [-1, 1]) k.tube("metal", [[s * (w / 2 - 0.05), h * 0.5, -d / 2 + 0.018], [s * (w / 2 - 0.05), h * 0.5, d * 0.1]], 0.009, { sides: 18 });
  return;
}

function coatrackRail(k, { p, w, d, h }) {
  for (const s of [-1, 1]) {
    k.pipe("metal", [[s * (w / 2 - 0.02), h, 0], [s * (w / 2 - 0.02), 0.03, 0], [s * (w / 2 - 0.02), 0.03, d / 2]], 0.0125, 0.03);
    k.tube("metal", [[s * (w / 2 - 0.02), 0.03, 0], [s * (w / 2 - 0.02), 0.03, -d / 2]], 0.0125);
  }
  k.tube("metal", [[-w / 2 + 0.008, h, 0], [w / 2 - 0.008, h, 0]], 0.0125);
  if (p.double) { k.tube("metal", [[-w / 2 + 0.02, h * 0.55, d * 0.22], [w / 2 - 0.02, h * 0.55, d * 0.22]], 0.0115); for (const s of [-1, 1]) k.tube("metal", [[s * (w / 2 - 0.02), h * 0.55, 0],
    [s * (w / 2 - 0.02), h * 0.55, d * 0.22]], 0.0095); }
  if (p.shelf) k.box("main", [0, h + 0.012, 0], [w, 0.02, d * 0.8], 0.003, { grain: "x" });
  if (p.wheels) for (const x of [-1, 1]) for (const z of [-1, 1]) { k.cyl("rubber", [x * (w / 2 - 0.02) - 0.011, 0, z * d * 0.46], 0.026, 0.022, { turn: [0, 0, -90], sides: 32 }); k.box("steel",
    [x * (w / 2 - 0.02), 0.024, z * d * 0.46], [0.03, 0.02, 0.026], 0.004); }
  k.box("main", [0, 0.1, 0], [w - 0.06, 0.018, d - 0.06], 0.002);
  if (p.clothes) hangers(k, w - 0.2, h, 7);
  return;
}

export function coatrack(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "wall") return coatrackWall(k, { p, w, d, h });
  if (p.kind === "rail") return coatrackRail(k, { p, w, d, h });
  const arms = p.arms ?? 4;
  if (p.ring) k.tube("legs", ellipse(w * 0.34, w * 0.34, 56).map(([a, b]) => [a, 0.42, b]), 0.007, { closed: true, sides: 12 });
  if (p.ring) for (let i = 0; i < 3; i++) k.at([0, 0.42, 0], () => k.tube("legs", [[0.018, 0, 0], [w * 0.34, 0, 0]], 0.005), { ry: i * 120 });
  if (p.clothes) for (const [i, slot] of ["accent", "main2"].entries()) k.at([i ? 0.15 : -0.15, h - 0.08, 0], () => k.sheet(slot, [0, 0, 0], (u, v) => { const a = v * TAU; const q = 0.03 + 0.13 * Math.min(1,
    u * 3.2) ** 0.7; return [Math.sin(a) * q * 0.6, -u * 0.85, Math.cos(a) * q + 0.007 * Math.sin(a * 8) * Math.min(1, u * 3)]; }, 26, 56, [0.85, 0.8]));
  k.lathe("legs", [0, 0.02, 0], [[0, 0], [0.024, 0], [0.026, 0.02], [0.019, 0.3], [0.019, h - 0.25], [0.022, h - 0.1], [0.014, h - 0.03], [0, h - 0.02]], { sides: 36 });
  for (let i = 0; i < Math.max(4, arms); i++)
    k.at(
      [0, 0, 0],
      () => {
        if (i < 4) k.at([0, 0, 0], () => k.curve("legs", [[0.02, 0.16, 0], [w * 0.28, 0.1, 0], [w * 0.48, 0.012, 0]], 0.0125, { flat: 1.2 }), { ry: i * 90 - (i * 360) / arms });
        if (i >= arms) return;
        k.curve("legs", [[0.016, h - 0.2, 0], [0.1, h - 0.17, 0], [0.16, h - 0.07, 0]], (t) => 0.0095 - 0.002 * t);
        k.ball("legs", [0.16, h - 0.07, 0], 0.014);
      },
      { ry: (i * 360) / arms },
    );
}

/** Одежда на плечиках. y — ось штанги: крючок ложится на неё сверху; room — сколько места под штангой. */
export function hangers(k, w, y, n, room = Infinity) {
  for (let i = 0; i < n; i++)
    k.at([-w / 2 + (w * (i + 0.5)) / n, y, 0], () => {
      const hook = Array.from({ length: 9 }, (_, j) => [0, Math.sin(-0.4 + j * 0.44) * 0.0145, Math.cos(-0.4 + j * 0.44) * 0.0145]);
      k.tube("metal", [...hook, [0, -0.018, -0.003], [0, -0.03, 0]], 0.0018, { sides: 6 });
      k.curve("legs", [[0, -0.08, -0.2], [0, -0.04, -0.08], [0, -0.03, 0], [0, -0.04, 0.08], [0, -0.08, 0.2]], 0.0062, { steps: 4, sides: 10 });
      const long = Math.min(room - 0.09, [0.72, 0.9, 0.66, 0.8, 1.0][i % 5]);
      k.sheet(
        ["accent", "main2", "accent2", "ink"][i % 4],
        [0, 0, 0],
        (u, v) => {
          const a = v * TAU;
          const z = Math.cos(a) * 0.206 * (1 + 0.05 * u);
          const thick = 0.004 + (0.021 + 0.012 * Math.sin(u * 3 + i)) * Math.min(1, u * 5);
          // Верхний край лежит на плечиках и повторяет их скат.
          const slope = 0.032 + 0.1 * Math.min(0.08, Math.abs(z)) + 0.33 * Math.max(0, Math.abs(z) - 0.08);
          return [Math.sin(a) * thick + 0.006 * Math.min(1, u * 5) * Math.sin(Math.cos(a) * 14 + i), -slope * (1 - 0.6 * u) - long * u, z];
        },
        12,
        24,
        [long, 0.9],
      );
    });
}

export function shoerack(k, o, p) {
  const n = p.n ?? Math.max(2, Math.round(o.h / 0.22));
  if (p.seat) k.cushion("leather", [0, o.h, 0], [o.w, 0.06, o.d], { r: 0.024, puff: [0.003, 0.008, 0.003] });
  for (const s of [-1, 1]) for (const z of [-1, 1]) k.cyl("metal", [s * (o.w / 2 - 0.012), 0, z * (o.d / 2 - 0.012)], 0.009, o.h);
  for (let i = 0; i < n; i++) {
    const y = 0.09 + ((o.h - 0.12) * i) / Math.max(1, n - 1);
    for (const s of [-1, 1]) k.tube("metal", [[s * (o.w / 2 - 0.012), y, -o.d / 2 + 0.012], [s * (o.w / 2 - 0.012), y, o.d / 2 - 0.012]], 0.0065, { sides: 12 });
    for (let j = 0; j < 7; j++)
      k.tube("metal", [[-o.w / 2 + 0.012, y, -o.d / 2 + 0.02 + ((o.d - 0.04) * j) / 6], [o.w / 2 - 0.012, y, -o.d / 2 + 0.02 + ((o.d - 0.04) * j) / 6]], 0.0052, { sides: 10 });
    if (!p.empty && (i < n - 1 || n === 1)) fill(k, "shoes", { x: 0, y: y + 0.005, z: 0, w: o.w - 0.06, h: 0.2, d: o.d - 0.03 }, i);
  }
}

export function umbrella(k, o, p) {
  if (p.holes) for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) k.at([0, o.h * (0.18 + j * 0.15), 0], () => k.cyl("dark", [0, 0, o.w * (0.452 + j * 0.0112)], 0.007, 0.0015, { turn: [90, 0, 0],
    sides: 16 }), { ry: i * 22.5 + (j % 2) * 11 });
  k.lathe("dark", [0, 0.004, 0], [[0, 0], [o.w * 0.41, 0]], { sides: 40 });
  k.lathe("main", [0, 0, 0], [[0, 0], [o.w * 0.42, 0], [o.w * 0.44, 0.005], [o.w * 0.5, o.h * 0.8], [o.w * 0.48, o.h * 0.8]], { sides: 56 });
  for (const [x, z, t] of [[-0.03, 0, 3], [0.03, 0.02, -4], [0, -0.05, 1], [0.01, 0.055, -2]].slice(0, p.n ?? 2))
    k.at(
      [x, -0.046, z],
      () => {
        k.lathe("accent", [0, 0.05, 0], [[0.004, 0], [0.024, 0.2], [0.026, 0.5], [0.006, 0.58]], { sides: 24 });
        k.curve("legs", [[0, 0.6, 0], [0, 0.78, 0], [0.025, 0.83, 0], [0.05, 0.8, 0], [0.05, 0.76, 0]], 0.0085);
      },
      { rz: t },
    );
}

function toyTeepee(k, { p, w, d, h }) {
  if (p.lights) { const at = (t) => { const a = t * Math.PI * 8; const q = (1 - t) * 0.9 + 0.06; return [Math.cos(a) * w * 0.33 * q, h * 0.05 + h * 0.76 * t, Math.sin(a) * d * 0.33 * q]; };
    // Гирлянда спущена спиралью с перекрестья жердей.
    k.tube("cord", [...Array.from({ length: 105 }, (_, i) => at(i / 104)), [0, h * 0.855, 0]], 0.0014, { sides: 5 });
    for (let i = 0; i < 26; i++) k.ball("glow", at(i / 26), 0.009, { sides: 10, rows: 7 }); k.light([0, h * 0.4, 0], { power: 120, kelvin: 2500 }); }
  if (p.flags) for (let i = 0; i < 7; i++) k.plate(["accent", "accent2", "wax"][i % 3], [(i - 3) * w * 0.062, h * (0.44 + 0.02 * ((i - 3) / 3) ** 2), d * 0.235], [[-w * 0.028,
    0], [w * 0.028, 0], [0, -w * 0.07]], 0.002);
  if (p.flags) k.tube("cord", Array.from({ length: 13 }, (_, i) => [((i - 6) / 6) * w * 0.217, h * (0.44 + 0.02 * ((i - 6) / 5.4) ** 2), d * 0.232]), 0.002, { sides: 6 });
  const top = h * 0.84;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
    k.tube("legs", [[x * w * 0.47, 0, z * d * 0.47], [-x * w * 0.08, h, -z * d * 0.08]], 0.0115);
  const side = (ry, gap) =>
    k.at(
      [0, 0, 0],
      () => {
        for (const s of gap ? [-1, 1] : [0])
          k.sheet(
            "main",
            [0, 0, 0],
            (u, v) => {
              const q = 1 - u * 0.93;
              const x = gap ? s * (1 - v * (1 - 0.22 * (1 - u) * 2.4 * Math.max(0, 0.75 - u))) : v * 2 - 1;
              return [x * w * 0.455 * q, 0.01 + top * u, d * 0.455 * q + 0.012 * Math.sin(v * 9 + u * 5) * q];
            },
            24,
            18,
            [top, w],
          );
      },
      { ry },
    );
  side(0, true);
  side(90);
  side(180);
  side(270);
  return k.cushion("accent", [0, 0.02, 0], [w * 0.84, 0.05, d * 0.84], { r: 0.024, puff: [0.01, 0.02, 0.01] });
}

function toyHorse(k, { p, w, d, h }) {
  if (p.saddle !== false) { k.cushion("leather", [0, h * 0.645, -d * 0.04], [w * 0.46, 0.06, d * 0.3], { r: 0.026, puff: [0.004, 0.014, 0.01] }); for (const s of [-1, 1]) { k.tube("leather", [[s * w * 0.28,
    h * 0.62, -d * 0.02], [s * w * 0.31, h * 0.36, 0]], 0.006, { flat: 0.5 }); k.tube("metal", ellipse(0.028, 0.032, 24).map(([a, b]) => [s * w * 0.31, h * 0.32 + b, a]), 0.0045, { closed: true, sides: 8 }); } }
  for (let i = 0; i < 9; i++) { const t = i / 8; k.at([0, h * (0.66 + 0.29 * t), d * (0.235 + 0.09 * t)], () => k.ball("accent", [0, 0, 0], [0.013, 0.03, 0.026], { sides: 14 }), { rx: -36 }); }
  for (const s of [-1, 1]) k.ball("black", [s * 0.037, h * 0.885, d * 0.43], 0.0085, { sides: 14 });
  if (p.back) k.pipe("legs", [[-w * 0.16, h * 0.58, -d * 0.2], [-w * 0.24, h * 0.86, -d * 0.3], [w * 0.24, h * 0.86, -d * 0.3], [w * 0.16, h * 0.58, -d * 0.2]], 0.014, 0.05);
  for (const s of [-1, 1]) {
    k.curve("legs", [[s * w * 0.32, 0.1, -d * 0.5], [s * w * 0.32, 0.026, -d * 0.18], [s * w * 0.32, 0.026, d * 0.18], [s * w * 0.32, 0.1, d * 0.5]], 0.0155);
    for (const z of [-1, 1])
      k.tube("legs", [[s * w * 0.32, 0.03, z * d * 0.22], [s * w * 0.16, h * 0.48, z * d * 0.16]], 0.0155);
  }
  k.ball("main", [0, h * 0.55, 0], [w * 0.3, h * 0.13, d * 0.3]);
  k.curve("main", [[0, h * 0.58, d * 0.2], [0, h * 0.74, d * 0.32], [0, h * 0.86, d * 0.36]], (t) => 0.066 - 0.018 * t);
  k.at([0, h * 0.86, d * 0.38], () => k.ball("main", [0, 0, 0.04], [0.045, 0.055, 0.115]), { rx: 32 });
  for (const s of [-1, 1]) k.at([s * 0.026, h * 0.94, d * 0.36], () => k.ball("main", [0, 0, 0], [0.012, 0.032, 0.012]), { rz: -s * 12 });
  k.curve("accent", [[0, h * 0.58, -d * 0.28], [0, h * 0.5, -d * 0.4], [0, h * 0.34, -d * 0.4]], (t) => 0.022 * (1 - 0.6 * t));
  return k.tube("legs", [[-w * 0.34, h * 0.76, d * 0.32], [w * 0.34, h * 0.76, d * 0.32]], 0.0125);
}

function toyBear(k, { p, h }) {
  const s = h / 0.5;
  if (p.scarf) k.tube("accent2", ellipse(0.085 * s, 0.08 * s, 40).map(([a, b]) => [a, 0.292 * s, b + 0.004]), 0.02 * s, { closed: true, sides: 14 });
  if (p.bow) for (const q of [-1, 1]) k.at([0, 0.285 * s, 0.07 * s], () => k.ball("pipered", [q * 0.03 * s, 0, 0], [0.03 * s, 0.018 * s, 0.01 * s], { sides: 18 }), { rz: q * 14 });
  const ball = (x, y, z, a, b = a, c = a, slot = "main") => k.ball(slot, [x * s, y * s, z * s], [a * s, b * s, c * s], { sides: 36 });
  ball(0, 0.16, 0, 0.13, 0.15, 0.115);
  ball(0, 0.37, 0.01, 0.105, 0.098, 0.098);
  ball(0, 0.345, 0.095, 0.045, 0.036, 0.034, "accent");
  ball(0, 0.362, 0.128, 0.013, 0.01, 0.008, "dark");
  for (const q of [-1, 1]) {
    ball(q * 0.085, 0.455, 0, 0.038, 0.038, 0.02);
    ball(q * 0.038, 0.392, 0.092, 0.0085, 0.0085, 0.006, "dark");
    ball(q * 0.13, 0.2, 0.045, 0.042, 0.085, 0.045);
    ball(q * 0.085, 0.045, 0.12, 0.052, 0.05, 0.095);
  }
  return k;
}

function toySlide(k, { p, w, d, h }) {
  if (p.hoop) { k.box("accent", [w * 0.4, h * 0.9, -d * 0.24], [0.04, h * 0.45, 0.04], 0.01); k.box("accent", [w * 0.51, h * 1.2, -d * 0.24], [w * 0.22 + 0.02, 0.04, 0.04], 0.006); k.box("ceramic", [w * 0.62,
    h * 1.12, -d * 0.24], [0.016, 0.24, 0.32], 0.004, { turn: [0, 0,
    0] }); k.tube("pipered", ellipse(0.1, 0.1, 40).map(([a, b]) => [w * 0.62 + 0.11 + a, h * 1.16, -d * 0.24 + b]), 0.008, { closed: true, sides: 10 }); }
  if (p.swing) { for (const x of [0.75, 1.75]) k.pipe("accent", [[w * x, 0.01, -d * 0.4], [w * x, h * 1.3, -d * 0.2], [w * x, 0.01, 0]], 0.03, 0.06); k.tube("accent", [[w * 0.75, h * 1.27, -d * 0.2], [w * 1.75,
    h * 1.27, -d * 0.2]], 0.026); for (const s of [-1, 1]) k.tube("rope", [[w * 1.25 + s * 0.15, h * 1.25, -d * 0.2], [w * 1.25 + s * 0.15, h * 0.36 + 0.01, -d * 0.2]], 0.006); k.box("main", [w * 1.25, h * 0.36,
      -d * 0.2], [0.34, 0.03, 0.18], 0.01, { steps: 4 }); }
  k.sheet(
    "main",
    [0, 0, 0],
    (u, v) => {
      const s = (v - 0.5) * 2;
      return [s * w * 0.32, h * 0.72 * (1 - u) ** 1.3 + 0.03 + Math.abs(s) ** 6 * 0.09, -d * 0.12 + u * d * 0.62];
    },
    30,
    14,
    [1, 0.5],
  );
  for (const s of [-1, 1]) {
    k.box("accent", [s * w * 0.4, 0, -d * 0.24], [0.045, h, d * 0.36], 0.018, { steps: 5 });
  }
  for (let i = 1; i < 4; i++) k.box("main", [0, (h * 0.72 * i) / 3.2 - 0.03, -d * 0.5 + i * d * 0.09], [w * 0.74, 0.035, d * 0.13], 0.01, { steps: 4 });
  return k.box("main", [0, h * 0.71, -d * 0.18], [w * 0.74, 0.03, d * 0.16], 0.008);
}

export function toy(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "teepee") return toyTeepee(k, { p, w, d, h });
  if (p.kind === "blocks") {
    if (p.extra) { k.lathe("accent", [w * 0.62, 0, d * 0.1], [[0, 0], [w * 0.24, 0], [0, h * 0.6]], { sides: 4, turn: [0, 45, 0] }); k.cyl("accent2", [-w * 0.05, h, d * 0.02], w * 0.18, h * 0.3, { sides: 44 }); }
    if (p.marks !== false) for (const [x, y, z] of [[-0.25, 0, 0], [0.2, 0, 0.1]]) { const s = w * 0.09; for (const [a, b, c, e] of [[-1, 0, 0.35, 2], [1, 0, 0.35, 2], [0, 0.8, 1.6, 0.35], [0, -0.1, 1.6,
      0.35]]) k.box("paper", [x * w + a * s * 0.8, y + h * 0.25 + (b - e / 2) * s, z * d + w * 0.2], [c * s, e * s, 0.0016], 0.0004); }
    return [
      [-0.25, 0, 0, "accent"],
      [0.2, 0, 0.1, "accent2"],
      [-0.05, 1, 0.02, "main"],
      [0.24, 0, -0.32, "ink"],
    ].forEach(([x, y, z, slot]) => k.box(slot, [x * w, y * h * 0.5, z * d], [w * 0.4, h * 0.5, w * 0.4], 0.006, { steps: 4 }));
  }
  if (p.kind === "horse") return toyHorse(k, { p, w, d, h });
  if (p.kind === "bear") return toyBear(k, { p, h });
  if (p.kind === "easel") {
    if (p.art !== false) k.at([0, h * 0.94, 0.03], () => { const at = [0, -h * 0.27, 0.0052]; k.cyl("wax", [-w * 0.2, at[1] + h * 0.12, at[2]], w * 0.07, 0.0006, { turn: [90, 0, 0], sides: 28 }); k.box("bloom",
      [w * 0.1, at[1] - h * 0.12, at[2]], [w * 0.24, h * 0.13, 0.0006], 0); k.plate("accent", [w * 0.1, at[1] + h * 0.01, at[2]], [[-w * 0.15, 0], [w * 0.15, 0], [0, h * 0.09]], 0.0006); k.box("leaf", [0,
        at[1] - h * 0.14, at[2]], [w * 0.76, h * 0.02, 0.0005], 0); }, { rx: -14 });
    if (p.cups !== false) for (let i = 0; i < 4; i++) k.lathe(["accent", "pipeblue", "leaf", "wax"][i], [(i - 1.5) * w * 0.18, h * 0.38 + 0.02, d * 0.3], [[0, 0], [0.026, 0], [0.03, 0.05], [0.027, 0.05], [0.022,
      0.006]], { sides: 24 });
    for (const s of [-1, 1])
      for (const z of [-1, 1])
        k.tube("legs", [[s * w * 0.46, 0, z * d * 0.46], [s * w * 0.4, h, z * 0.02]], 0.0125);
    for (const z of [-1, 1]) k.at([0, h * 0.94, z * 0.03], () => k.box(z > 0 ? "chalk" : "paper", [0, -h * 0.52, 0], [w * 0.82, h * 0.5, 0.01], 0.002), { rx: -z * 14 });
    return k.box("legs", [0, h * 0.38, d * 0.3], [w * 0.86, 0.02, 0.09], 0.003);
  }
  if (p.kind === "slide") return toySlide(k, { p, w, d, h });
  return k;
}
