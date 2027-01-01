/** Стулья, табуреты, рабочие кресла. */
import { crossed, foldingChair } from "./folding.js";
import { ellipse, roundedRect } from "../geometry.js";
import { barrel, tufts } from "./seating.js";

const taper = (h, top = 0.019, low = 0.012) => [[0, 0], [low * 0.85, 0], [low, 0.003], [top, h - 0.01], [top, h], [0, h]];
function chairWood(k, { p, w, d, h, seat, kind }) {
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.022);
    k.curve(
      "legs",
      [[x, 0, -d / 2 + 0.005], [x, seat * 0.5, -d / 2 + 0.035], [x, seat, -d / 2 + 0.035], [x * 0.96, h - 0.12, -d / 2 + 0.0], [x * 0.95, h - 0.02, -d / 2 - 0.018]],
      (t) => 0.0165 - 0.003 * Math.abs(t - 0.4),
      { sides: 18 },
    );
    k.lathe("legs", [x, 0, d / 2 - 0.03], taper(seat - 0.015, 0.0185, 0.013), { sides: 26 });
    k.box("legs", [x, seat - 0.085, 0.0], [0.018, 0.05, d - 0.08], 0.003, { grain: "z" });
    k.cyl("legs", [x, seat * 0.42, -d / 2 + 0.03], 0.009, d - 0.06, { turn: [90, 0, 0], sides: 16 });
  }
  for (const z of [-d / 2 + 0.035, d / 2 - 0.03]) k.box("legs", [0, seat - 0.085, z], [w - 0.06, 0.05, 0.018], 0.003, { grain: "x" });
  if (p.soft) k.cushion("main", [0, seat - 0.03, 0.005], [w - 0.012, 0.055, d - 0.03], { r: 0.022, puff: [0.004, 0.018, 0.004] });
  else k.slab("main", [0, seat - 0.034, 0.005], roundedRect(w - 0.005, d - 0.02, 0.05), 0.026, { r: 0.008 });
  const y0 = seat + 0.1;
  const zb = -d / 2 + 0.0;
  const rail = (y, height, bow = 0.03) =>
    k.sheet(
      "legs",
      [0, y, zb - (y - seat) * 0.045],
      (u, v) => {
        const a = v * Math.PI * 2;
        const x = (u - 0.5) * (w - 0.05);
        return [x, height / 2 + Math.sin(a) * height * 0.5, -bow * (1 - (2 * u - 1) ** 2) + Math.cos(a) * 0.0085 + 0.02];
      },
      24,
      20,
      [w, 0.1],
    );
  rail(h - 0.1, 0.085);
  if (kind === "cross")
    for (const s of [-1, 1])
      k.curve("legs", [[-s * (w / 2 - 0.05), y0 - 0.07, zb + 0.03], [0, (y0 + h - 0.1) / 2, zb - 0.02], [s * (w / 2 - 0.05), h - 0.1, zb - 0.0]], 0.0085, { flat: 0.6 });
  else if (kind === "spindle")
    for (let i = -3; i <= 3; i++)
      k.curve(
        "legs",
        [[(i * (w - 0.12)) / 7, seat - 0.01, zb + 0.035], [(i * (w - 0.11)) / 7, (seat + h) / 2, zb - 0.008], [(i * (w - 0.1)) / 7, h - 0.08, zb - 0.022]],
        (t) => 0.0062 + 0.0028 * Math.sin(t * Math.PI),
        { sides: 14 },
      );
  else {
    // Поперечин столько, сколько помещается между сиденьем и верхней планкой.
    const free = h - 0.1 - seat;
    if (free > 0.3) rail(seat + free * 0.66, 0.05, 0.026);
    rail(seat + free * 0.36, 0.05, 0.02);
  }
  return;
}

function chairShell(k, { p, w, d, h, seat }) {
  const tub = false;
  const soft = p.soft ?? tub;
  const form = (inset) => (u, v) => {
    const x = (v - 0.5) * 2;
    const back = Math.max(0, u - 0.52) / 0.48;
    const curveUp = back ** 1.35;
    const side = Math.abs(x) ** 3;
    const depth = d / 2 - (u / 0.52) * (d - 0.1);
    const wide = (w / 2 - inset) * (1 - (tub ? 0.03 : 0.1) * back ** 2) * (u < 0.1 ? 0.93 + 0.7 * u : 1);
    return [
      x * wide,
      seat -
        0.02 +
        inset * 0.7 +
        (h - seat) * curveUp * (1 - (tub ? 0.04 : 0.2) * side * back) +
        side * (tub ? 0.17 * Math.min(1, u * 2.4) * (1 - back) : 0.05 * (1 - back)) -
        0.02 * Math.sin(Math.min(1, u * 1.6) * Math.PI) * (1 - x * x) -
        (u < 0.08 ? (0.08 - u) * 0.25 : 0),
      (u < 0.52 ? depth : -d / 2 + 0.1 - 0.1 * Math.sin((back * Math.PI) / 2)) + inset * 0.8 * back + side * (tub ? 0.22 : 0.07) * back,
    ];
  };
  k.sheet("main", [0, 0, 0], form(0), 40, 28, [1, 0.5]);
  k.sheet("main", [0, 0, 0], form(soft ? 0.032 : 0.009), 40, 28, [1, 0.5]);
  // Кромка соединяет лицевую и тыльную поверхности скорлупы.
  const [a, b] = [form(0), form(soft ? 0.032 : 0.009)];
  const rim = [...Array(29)]
    .map((_, i) => [1, i / 28])
    .concat([...Array(40)].map((_, i) => [1 - (i + 1) / 40, 1]), [...Array(28)].map((_, i) => [0, 1 - (i + 1) / 28]), [...Array(39)].map((_, i) => [(i + 1) / 40, 0]));
  k.tube("main", rim.map(([u, v]) => a(u, v).map((q, i) => (q + b(u, v)[i]) / 2)), soft ? 0.017 : 0.0056, { closed: true, sides: 10 });
  base(k, p.base ?? "wood", w, d, seat - 0.038);
  return;
}

function chairSoft(k, { p, w, d, h, seat }) {
  k.cushion("main", [0, seat - 0.07, 0.01], [w - 0.01, 0.09, d - 0.05], { r: 0.035, puff: [0.006, 0.018, 0.006] });
  k.at([0, seat - 0.02, -d / 2 + 0.04], () => k.cushion("main", [0, 0, 0], [w - 0.03, h - seat + 0.01, 0.06], { r: 0.026, puff: [0.004, 0.006, 0.016] }), { rx: -8 });
  if (p.tufted) k.at([0, seat + 0.1, -d / 2 + 0.054], () => tufts(k, w - 0.1, h - seat - 0.14, 0, 0.13), { rx: -8 });
  if (p.arms)
    for (const s of [-1, 1])
      k.pipe(
        p.base === "sled" ? "legs" : "main",
        [[s * (w / 2 - 0.005), seat - 0.03, d / 2 - 0.12], [s * (w / 2 - 0.005), seat + 0.2, d / 2 - 0.14], [s * (w / 2 - 0.005), seat + 0.22, -d / 2 + 0.05]],
        0.014,
        0.05,
      );
  base(k, p.base ?? "wood", w, d, seat - 0.06);
  return;
}

/** Стулья: kind задаёт конструкцию, slots — main (обивка или корпус) и legs. */
export function chair(k, o, p) {
  const { w, d, h } = o;
  const seat = p.seat ?? Math.min(0.46, h * 0.55);
  const kind = p.kind ?? "wood";
  const splay = (list, r) => k.legs(w, d, (x, z) => k.at([0, 0, 0], () => k.lathe("legs", [0, 0, 0], list, { sides: 24 }), { rx: -z * r, rz: x * r }), 0.05);
  if (kind === "wood" || kind === "cross" || kind === "spindle") return chairWood(k, { p, w, d, h, seat, kind });
  if (kind === "tub") {
    barrel(k, w, d, h, seat - 0.12, 0.034, 0.34);
    k.cushion("main", [0, seat - 0.09, 0.02], [w * 0.78, 0.1, d * 0.8], { r: 0.045, puff: [0.02, 0.018, 0.03], cells: 22 });
    base(k, p.base ?? "wood", w, d, seat - 0.09);
    return;
  }
  if (kind === "shell") return chairShell(k, { p, w, d, h, seat });
  if (kind === "soft") return chairSoft(k, { p, w, d, h, seat });
  if (kind === "metal") {
    k.slab("main", [0, seat - 0.01, 0], roundedRect(w - 0.04, d - 0.05, 0.06), 0.012, { r: 0.005 });
    splay([[0, 0], [0.012, 0], [0.012, 0.004], [0.014, seat - 0.006], [0, seat - 0.006]], 6);
    k.pipe("main", [[-w / 2 + 0.04, seat, -d / 2 + 0.05], [-w / 2 + 0.03, h, -d / 2 - 0.01], [w / 2 - 0.03, h, -d / 2 - 0.01], [w / 2 - 0.04, seat, -d / 2 + 0.05]], 0.0105, 0.07);
    k.sheet("main", [0, 0, 0], (u, v) => [(v - 0.5) * 0.12, seat + (h - seat) * u, -d / 2 + 0.05 - 0.06 * u - 0.012 * Math.cos((v - 0.5) * Math.PI)], 12, 8, [0.4, 0.12]);
    return;
  }
  if (kind === "folding") foldingChair(k, o, seat);
}

/** Основания стульев и кресел. */
export function base(k, kind, w, d, h) {
  if (kind === "wood" || kind === "steel") {
    const r = kind === "wood" ? [0.017, 0.011] : [0.0095, 0.0075];
    k.legs(w * 0.72, d * 0.72, (x, z) => k.at([x * 0.06, 0, z * 0.05], () => k.lathe("legs", [0, 0, 0], taper(h, ...r), { sides: 22 }), { rx: -z * 9, rz: x * 9 }), 0.03);
    const wide = Math.max(0, 0.45 - w) * 0.25 + Math.max(0, 0.42 - h) * 0.34; // у детских и низких стульев ножки ближе к краю
    k.box("dark", [0, h - 0.012, 0], [w * 0.58 + wide, 0.044, d * 0.58 + wide], 0.004);
  } else if (kind === "sled") {
    for (const s of [-1, 1])
      k.pipe("legs", [[s * w * 0.3, h, d * 0.3], [s * w * 0.4, 0.008, d * 0.4], [s * w * 0.4, 0.008, -d * 0.4], [s * w * 0.3, h, -d * 0.3]], 0.0078, 0.03);
    for (const z of [-1, 1])
      k.tube("legs", [[-w * 0.3, h - 0.006, z * d * 0.3], [w * 0.3, h - 0.006, z * d * 0.3]], 0.007);
    k.box("dark", [0, h - 0.012, 0], [w * 0.58, 0.044, d * 0.62], 0.004);
  } else if (kind === "disc") {
    k.lathe("legs", [0, 0, 0], [[0, 0], [w * 0.42, 0], [w * 0.425, 0.004], [w * 0.41, 0.012], [0.05, 0.02], [0.028, 0.05], [0.026, h]], { sides: 64 });
  } else if (kind === "star" || kind === "castors") {
    const wheels = kind === "castors";
    const y = wheels ? 0.062 : 0.012;
    for (let i = 0; i < 5; i++)
      k.at(
        [0, 0, 0],
        () => {
          k.curve("legs", [[0.02, y + 0.05, 0], [0.12, y + 0.036, 0], [0.31, y + 0.008, 0]], (t) => 0.019 - 0.009 * t, { flat: 0.8 });
          if (wheels) k.cyl("metal", [0.31, 0.026, 0], 0.0082, 0.042, { sides: 14 });
          if (wheels) for (const s of [-1, 1]) k.cyl("dark", [0.31, 0.028, s * 0.017 - 0.009], 0.028, 0.018, { turn: [90, 0, 0], sides: 28, bevel: 0.005 });
        },
        { ry: i * 72 + 18 },
      );
    k.cyl("legs", [0, y, 0], 0.03, 0.09, { bevel: 0.006 });
    k.cyl("dark", [0, y + 0.08, 0], 0.025, (h - y) * 0.45);
    k.cyl("metal", [0, y + 0.1, 0], 0.014, h - y - 0.1);
  }
}

export function stool(k, o, p) {
  const { w, d, h } = o;
  const bar = h > 0.6;
  const seat = p.back ? h - 0.24 : h;
  if (p.kind === "folding") return crossed(k, o);
  if (p.kind === "wood") {
    k.slab("main", [0, seat - 0.034, 0], ellipse(w / 2, d / 2, 64), 0.034, { r: 0.012, steps: 4 });
    k.legs(w * 0.78, d * 0.78, (x, z) => k.at([0, 0, 0], () => k.lathe("legs", [0, 0, 0], taper(seat - 0.02, 0.019, 0.013), { sides: 24 }), { rx: -z * 7, rz: x * 7 }), 0.02);
    if (bar)
      k.tube("legs", ellipse(w * 0.4, d * 0.4, 48).map(([x, z]) => [x, 0.28, z]), 0.008, { closed: true });
  } else {
    // Сиденье на диске поворачивается вокруг стойки.
    const swivel = (build) => ((p.base ?? "disc") === "disc" ? k.moves({ kind: "turn", axis: "y", angle: 110, group: "swivel" }, [0, 0, 0], build) : build());
    if (p.back)
      swivel(() => k.sheet(
        "main",
        [0, 0, 0],
        (u, v) => {
          const a = v * Math.PI * 2;
          const t = (u - 0.5) * Math.PI * 1.05;
          return [Math.sin(t) * w * 0.48, seat + 0.13 + Math.sin(a) * 0.1, -Math.cos(t) * d * 0.47 + Math.cos(a) * 0.022 * Math.cos(t)];
        },
        36,
        20,
        [0.9, 0.3],
      ));
    swivel(() => k.cushion("main", [0, seat - 0.075, 0], [w * 0.95, 0.08, d * 0.92], { r: 0.038, puff: [0.008, 0.014, 0.008] }));
    base(k, p.base ?? "disc", w, d, seat - 0.07);
    if (p.back) swivel(() => k.box("metal", [0, seat - 0.05, -d * 0.45], [0.07, 0.1, 0.012], 0.003));
    if (bar && (p.base ?? "disc") === "disc") for (const s of [-1, 1]) k.tube("legs", [[0, 0.26, 0], [s * w * 0.36, 0.26, 0.03]], 0.0065, { sides: 12 });
    if (bar && (p.base ?? "disc") === "disc")
      k.tube("legs", ellipse(w * 0.36, d * 0.36, 48).map(([x, z]) => [x, 0.26, z + 0.03]), 0.0085, { closed: true });
    if (bar && p.base === "sled")
      for (const z of [-1, 1])
        k.tube("legs", [[-w * 0.37, 0.27, z * d * 0.37], [w * 0.37, 0.27, z * d * 0.37]], 0.007);
  }
}

export function officechair(k, o, p) {
  const { w, d } = o;
  base(k, "castors", w, d, 0.44);
  k.moves({ kind: "turn", axis: "y", angle: 120, group: "swivel" }, [0, 0, 0], () => officeseat(k, o, p));
}
function officeseat(k, { w, d, h }, p) {
  k.cushion("main", [0, 0.44, 0.02], [w * 0.8, 0.085, d * 0.76], { r: 0.04, puff: [0.01, 0.014, 0.012], cells: 20 });
  const back = h - 0.56;
  const slot = p.mesh ? "mesh" : "main";
  if (p.mesh)
    k.sheet(
      slot,
      [0, 0, 0],
      (u, v) => {
        const x = (v - 0.5) * 2 * (1 - Math.abs(2 * u - 1) ** 5) ** 0.2;
        return [x * w * 0.37 * (1 - 0.16 * u ** 3), 0.56 + back * (p.head ? 0.76 : 1) * u, -d * 0.36 - 0.05 * Math.sin(u * Math.PI * 1.1 + 0.4) + 0.05 * x * x];
      },
      26,
      20,
      [back, w * 0.74],
    );
  if (!p.mesh) k.at([0, 0.55, -d * 0.38], () => k.cushion("main", [0, 0, 0], [w * 0.76, back * (p.head ? 0.8 : 1), 0.08], { r: 0.036, puff: [0.01, 0.01, 0.024], cells: 22 }), { rx: -5 });
  else {
    const edge = [...Array(33)].map((_, i) => {
      const a = (i / 32) * Math.PI * 2;
      const [x, u] = [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.4, 0.5 + 0.5 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.4];
      return [x * w * 0.37 * (1 - 0.16 * u ** 3), 0.56 + back * (p.head ? 0.76 : 1) * u, -d * 0.36 - 0.05 * Math.sin(u * Math.PI * 1.1 + 0.4) + 0.05 * x * x];
    });
    k.tube("dark", edge.slice(0, -1), 0.01, { closed: true });
  }
  k.curve("dark", [[0, 0.44, -0.06], [0, 0.46, -d * 0.36], [0, 0.62, -d * 0.45], [0, 0.56 + back * 0.55, -d * 0.44]], 0.018);
  // Подголовник держит стойка от верха спинки.
  if (p.head) k.tube("dark", [[0, 0.56 + back * 0.5, -d * 0.43], [0, h - 0.09, -d * 0.395]], 0.012);
  if (p.head) k.at([0, h - 0.17, -d * 0.38], () => k.cushion(p.gaming ? "accent" : "main", [0, 0, 0], [w * 0.42, 0.16, 0.07], { r: 0.032, puff: [0.006, 0.006, 0.016] }));
  if (p.gaming) for (const s of [-1, 1]) k.at([s * w * 0.34, 0.6, -d * 0.33], () => k.cushion("accent", [0, 0, 0], [0.09, back * 0.62, 0.11], { r: 0.036, puff: [0.008, 0.008, 0.012] }), { ry: -s * 24 });
  for (const s of [-1, 1]) {
    k.curve("dark", [[s * w * 0.3, 0.44, -0.02], [s * w * 0.46, 0.46, -0.02], [s * w * 0.47, 0.62, -0.02]], 0.013);
    k.cushion("dark", [s * w * 0.46, 0.62, 0.02], [0.075, 0.026, 0.25], { r: 0.012, puff: [0, 0.003, 0] });
  }
}
