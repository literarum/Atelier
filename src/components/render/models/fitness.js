/** Спортивный инвентарь и тренажёры для дома. */
import { ellipse, roundedRect } from "../geometry.js";
import { run } from "./carcass.js";

const TAU = Math.PI * 2;
const X = { turn: [0, 0, -90] };
const Z = { turn: [90, 0, 0] };
/** Блин штанги: диск с буртиком, прорезями и цветным кольцом. Ось — вдоль x. */
function plateDisc(k, x, y, z, r, t, slot = "main") {
  k.lathe(slot, [x, y, z], [[0.026, 0], [r * 0.3, 0], [r * 0.34, t * 0.2], [r * 0.8, t * 0.2], [r * 0.86, 0], [r, t * 0.06], [r, t * 0.94], [r * 0.86, t], [r * 0.8, t * 0.8], [r * 0.34, t * 0.8], [r * 0.3, t],
    [0.026, t]], { ...X, sides: 64 });
  k.lathe("metal", [x - 0.0006, y, z], [[0.025, 0], [0.042, 0], [0.042, t + 0.0012], [0.025, t + 0.0012]], { ...X, sides: 36 });
}
/** Гантель вдоль x. form: hex, round, vinyl, dial. */
function dumbbell(k, [x, y, z], w, r, form) {
  k.at([x, y, z], () => {
    k.tube("metal", [[-w * 0.3, 0, 0], [w * 0.3, 0, 0]], (t) => r * 0.27 * (1 + 0.18 * Math.sin(t * Math.PI)), { sides: 24 });
    for (let i = 0; i < 12; i++) k.tube("steel", ellipse(r * 0.315, r * 0.315, 24).map(([a, b]) => [-w * 0.14 + (i * w * 0.28) / 11, a, b]), 0.0007, { closed: true, sides: 5 });
    for (const s of [-1, 1]) {
      if (form === "round") { for (let i = 0; i < 3; i++) plateDisc(k, s * (w * 0.24 + i * w * 0.075) + (s > 0 ? 0 : -w * 0.07), 0, 0, r * (1 - i * 0.12), w * 0.07); k.cyl("metal", [s * w * 0.48 - 0.008, 0, 0],
        r * 0.42, 0.016, { ...X, sides: 8 }); }
      else if (form === "vinyl") k.ball("main", [s * w * 0.36, 0, 0], [w * 0.15, r, r], { sides: 40, rows: 24 });
      else k.lathe("rubber", [s > 0 ? w * 0.22 : -w * 0.5, 0, 0], [[0, 0], [r * 0.82, 0], [r, w * 0.03], [r, w * 0.25], [r * 0.82, w * 0.28], [0, w * 0.28]], { ...X, sides: 6 });
    }
  });
}
/** Гиря с дужкой. */
function kettlebell(k, [x, y, z], r, slot) {
  k.lathe(slot, [x, y, z], [[0, 0], [r * 0.62, 0], [r * 0.9, r * 0.26], [r, r * 0.8], [r * 0.92, r * 1.25], [r * 0.5, r * 1.66], [0, r * 1.76]], { sides: 56, smooth: 3 });
  k.curve("metal", [[x - r * 0.44, y + r * 1.5, z], [x - r * 0.68, y + r * 2.1, z], [x - r * 0.4, y + r * 2.56, z], [x + r * 0.4, y + r * 2.56, z], [x + r * 0.68, y + r * 2.1, z], [x + r * 0.44, y + r * 1.5,
    z]], r * 0.17, { sides: 24 });
  k.cyl("plate", [x, y + r * 0.86, z + r * 0.97], r * 0.36, 0.0025, { ...Z, sides: 36 });
}

const KINDS = {
  dumbbell: (k, { w, d, h }, p) => { const n = p.n ?? 2; const r = Math.min(h * 0.5, d / n / 2.05); for (let i = 0; i < n; i++) dumbbell(k, [0, r, n === 1 ? 0 : -d * 0.27 + (i * d * 0.54) / (n - 1)], w, r, p.form); },
  kettlebell: (k, { w, h }, p) => { const n = p.n ?? 1; for (let i = 0; i < n; i++) kettlebell(k, [n === 1 ? 0 : -w / 2 + (w * (i + 0.5)) / n, 0, 0], Math.min(w / n / 2.05, h / 2.75) * (1 - 0.13 * (n - 1 - i)),
    ["main", "accent", "pipeblue", "leaf"][i % 4]); },
  /** Штанга на полу или на стойках со скамьёй. */
  barbell(k, { w, d, h }, p) {
    const r = p.form === "rack" ? 0.2 : Math.min(h, d) / 2;
    const y = p.form === "rack" ? h * 0.86 : r;
    const z = p.form === "rack" ? -d * 0.36 : 0;
    const bar = () => {
      k.tube("metal", [[-w / 2, 0, 0], [w / 2, 0, 0]], 0.0135, { sides: 24 });
      for (const s of [-1, 1]) { k.tube("metal", [[s * w * 0.32, 0, 0], [(s * w) / 2, 0, 0]], 0.0245, { sides: 28 }); const n = p.plates ?? 3; for (let i = 0; i < n; i++) plateDisc(k,
        s * (w * 0.33 + i * 0.036) + (s < 0 ? -0.032 : 0), 0, 0, r * (1 - i * 0.17), 0.032, ["main", "accent", "pipeblue", "uiamber", "leaf"][i % 5]); k.cyl("accent", [s * (w * 0.33 + n * 0.036) - 0.012, 0, 0],
          0.036, 0.024, { ...X, sides: 28 }); }
    };
    k.at([0, y + (p.form === "rack" ? 0.03 : 0), z], bar);
    if (p.form !== "rack") return;
    for (const s of [-1, 1]) { k.box("legs", [s * w * 0.3, 0.05, z - 0.04], [0.06, h * 0.86, 0.06], 0.004); k.box("legs", [s * w * 0.3, 0, 0], [0.06, 0.05, d], 0.004); k.pipe("legs", [[s * w * 0.3, y - 0.02, z - 0.025],
      [s * w * 0.3, y - 0.02, z + 0.05], [s * w * 0.3, y + 0.03, z + 0.06]], 0.011, 0.02); for (let i = 0; i < 9; i++) k.cyl("dark", [s * w * 0.3, h * (0.24 + i * 0.07), z - 0.0095], 0.008, 0.002, { ...Z, sides: 16 }); }
    k.box("legs", [0, h * 0.16, z - 0.04], [w * 0.6, 0.05, 0.05], 0.004);
    k.cushion("leather", [0, 0.4, d * 0.12], [0.28, 0.07, d * 0.76], { r: 0.02, puff: [0.004, 0.006, 0.004] });
    k.box("legs", [0, 0.36, d * 0.12], [0.07, 0.04, d * 0.7], 0.003);
    for (const q of [-0.16, 0.42]) { k.box("legs", [0, 0.03, d * q], [0.06, 0.34, 0.06], 0.003); k.box("legs", [0, 0, d * q], [0.42, 0.04, 0.06], 0.003); }
  },
  /** Эллипсоид: маховик, педали, рычаги, экран. */
  elliptic(k, { w, d, h }, p) {
    if (p.bottle) k.box("dark", [w * 0.36 - 0.07, h * 0.555, 0], [0.09, 0.008, 0.07], 0.003);
    if (p.bottle) k.lathe("clearware", [w * 0.36 - 0.08, h * 0.56, 0], [[0, 0], [0.034, 0], [0.034, 0.14], [0.014, 0.17], [0.014, 0.19], [0, 0.19]], { sides: 28 });
    if (p.wheels !== false) for (const s of [-1, 1]) k.cyl("rubber", [w * 0.485, 0.034, s * d * 0.3 - 0.012], 0.034, 0.024, { ...Z, sides: 28 });
    if (p.tablet) k.at([w * 0.33, h * 0.86, 0], () => { k.box("tv", [-0.016, 0.192, 0], [0.008, 0.18, 0.25], 0.003); k.box("dark", [-0.02, 0.186, 0], [0.03, 0.012, 0.2], 0.004); }, { rz: -18 });
    for (const x of [-0.46, 0.44]) { k.box("dark", [x * w, 0, 0], [0.07, 0.05, d], 0.012); for (const s of [-1, 1]) k.cyl("rubber", [x * w, 0.03, s * d * 0.47 - 0.01], 0.03, 0.02, { ...Z, sides: 24 }); }
    k.box("main", [0, 0.045, 0], [w * 0.92, 0.055, 0.07], 0.012);
    k.lathe("main", [w * 0.2, h * 0.27, -d * 0.13], [[0, 0], [h * 0.17, 0.004], [h * 0.2, d * 0.05], [h * 0.2, d * 0.21], [h * 0.17, d * 0.26], [0, d * 0.26]], { ...Z, sides: 72 });
    k.moves(run({ kind: "spin", axis: "z", speed: -5 }), [w * 0.2, h * 0.27, 0], () => { for (const s of [-1, 1]) { k.box("metal", [0, s > 0 ? 0 : -h * 0.13, s * d * 0.148], [0.03, h * 0.13, 0.016],
      0.004); k.cyl("accent", [0, 0, s > 0 ? d * 0.128 : -d * 0.128 - 0.008], h * 0.07, 0.008, { ...Z, sides: 40 }); } });
    for (const s of [-1, 1]) {
      k.moves(run({ kind: "turn", axis: "z", angle: s * 14, loop: 2.6 }), [w * 0.34, h * 0.62, s * d * 0.3], () => { k.pipe("metal", [[0, -h * 0.4, 0], [0, 0.05, 0], [-w * 0.06, h * 0.22, 0], [-w * 0.12,
        h * 0.36, -s * d * 0.05]], 0.0165, 0.08, { sides: 22 }); k.tube("rubber", [[-w * 0.065, h * 0.24, -s * 0.004], [-w * 0.12, h * 0.36, -s * d * 0.05]], 0.0205, { sides: 24 }); });
      k.tube("metal", [[w * 0.47, h * 0.255, s * d * 0.3], [-w * 0.4, h * 0.13, s * d * 0.27]], 0.0185, { sides: 22 });
      k.at([-w * 0.16, h * 0.19, s * d * 0.27], () => { k.slab("rubber", [0, 0, 0], roundedRect(0.36, 0.15, 0.04), 0.022, { r: 0.006 }); for (let i = 0; i < 8; i++) k.box("dark", [-0.14 + i * 0.04, 0.022, 0],
        [0.012, 0.004, 0.11], 0.001); }, { rz: -8 });
      k.cyl("rubber", [-w * 0.42, h * 0.13, s * d * 0.27 - 0.012], 0.032, 0.024, { ...Z, sides: 28 });
    }
    k.box("main", [w * 0.36, 0.09, 0], [0.09, h * 0.7, 0.08], 0.02, { steps: 5 });
    k.cyl("metal", [w * 0.34, h * 0.62, -d * 0.31], 0.0145, d * 0.62, { ...Z, sides: 28 }); k.tube("metal", [[w * 0.355, h * 0.72, 0], [w * 0.335, h * 0.93, 0]], 0.017, { sides: 24 });
    k.at([w * 0.33, h * 0.86, 0], () => { k.box("dark", [0, 0, 0], [0.05, 0.2, 0.32], 0.016); k.box("screen", [-0.0255, 0.05, 0], [0.002, 0.11, 0.2], 0.0005); }, { rz: -18 });
  },
  /** Гребной тренажёр: направляющая, сиденье на роликах, водяной бак или маховик. */
  rower(k, { w, d, h }, p) {
    for (const s of [-1, 1]) k.box("main", [0.02, h * 0.36, s * 0.05], [w * 0.92, 0.06, 0.026], 0.005);
    k.box("main", [-w * 0.46, 0, 0], [0.06, h * 0.4, d * 0.5], 0.008);
    for (const s of [-1, 1]) k.box("main", [w * 0.4, 0, s * d * 0.34], [w * 0.16, h * 0.42, 0.03], 0.008);
    if (p.form === "water") { k.cyl("steel", [w * 0.38, h * 0.42, 0], 0.014, h * 0.35, { sides: 28 }); k.lathe("clearware", [w * 0.38, h * 0.42, 0], [[0, 0], [d * 0.4, 0.01], [d * 0.44, h * 0.1], [d * 0.4,
      h * 0.3], [0, h * 0.34]], { sides: 64, smooth: 3 }); k.lathe("pipeblue",
      [w * 0.38, h * 0.43, 0], [[0, 0], [d * 0.38, 0.008], [d * 0.42, h * 0.09], [d * 0.42, h * 0.17], [0, h * 0.17]], { sides: 60, smooth: 3 }); k.moves(run({ kind: "spin", axis: "y", speed: 5 }), [w * 0.38,
        h * 0.5, 0], () => { for (let i = 0; i < 4; i++) k.at([0, 0, 0], () => k.box("metal", [d * 0.17, 0, 0], [d * 0.3, 0.05, 0.004], 0.001), { ry: i * 90 }); }); }
    else { k.lathe("main", [w * 0.4, h * 0.62, -d * 0.12], [[0, 0], [h * 0.3, 0], [h * 0.34, d * 0.04], [h * 0.34, d * 0.2], [h * 0.3, d * 0.24], [0, d * 0.24]], { ...Z,
      sides: 72 }); for (let i = 0; i < 40; i++) k.at([w * 0.4, h * 0.62, d * 0.1205], () => k.box("dark", [0, h * 0.12, 0], [0.006, h * 0.15, 0.0016], 0.0005), { rz: i * 9 }); }
    k.moves(run({ kind: "slide", shift: [w * 0.34, 0, 0], loop: 2.2 }), [-w * 0.3, h * 0.36 + 0.06, 0], () => { k.cushion("leather", [0, 0.045, 0], [0.24, 0.055, 0.34], { r: 0.022, puff: [0.01, 0.014,
      0.01] }); k.box("metal", [0, 0, 0], [0.2, 0.05, 0.12], 0.004); });
    for (const s of [-1, 1]) k.at([w * 0.2, h * 0.44, s * 0.13], () => { k.box("dark", [0, 0, 0], [0.02, 0.3, 0.11], 0.006); k.box("accent", [-0.02, 0.17, 0], [0.012, 0.035, 0.12], 0.003); }, { rz: 32 });
    k.tube("metal", [[w * 0.14, h * 0.72, -d * 0.4], [w * 0.14, h * 0.72, d * 0.4]], 0.0135, { sides: 22 });
    for (const s of [-1, 1]) k.cyl("rubber", [w * 0.14, h * 0.72, s * d * 0.27 - 0.06], 0.017, 0.12, { ...Z, sides: 24 });
    k.box("cord", [w * 0.25, h * 0.718, 0], [w * 0.22, 0.003, 0.025], 0.0005);
    k.at([w * 0.3, h * 0.92, 0], () => { k.box("dark", [0, 0, 0], [0.02, 0.13, 0.19], 0.008); k.box("screen", [-0.0106, 0.02, 0], [0.0014, 0.09, 0.15], 0.0004); }, { rz: -20 });
    k.tube("metal", [[w * 0.36, h * 0.7, 0], [w * 0.3, h * 0.94, 0]], 0.011);
  },
  /** Мячи: футбольный, баскетбольный, теннисный, медицинский. */
  balls(k, { w, h }, p) {
    const r = Math.min(w, h) / 2;
    if (p.form === "basket") { k.ball("main", [0, r, 0], r, { sides: 64, rows: 40 }); for (const [a, b] of [[0, 0], [90, 0], [0, 90]]) k.at([0, r, 0], () => k.tube("dark", ellipse(r * 1.0005, r * 1.0005,
      72).map(([x, y]) => [x, y, 0]), r * 0.013, { closed: true, sides: 6 }), { ry: a, rx: b }); return [-1, 1].forEach((s) => k.tube("dark", ellipse(r * 0.72, r * 0.82, 64).map(([x,
        y]) => [s * Math.sqrt(Math.max(0, r * r * 1.001 - x * x - y * y)), r + y, x]), r * 0.013, { closed: true, sides: 6 })); }
    if (p.form === "football") { k.ball("main", [0, r, 0], r, { sides: 64, rows: 40 }); const g = (1 + Math.sqrt(5)) / 2; for (const [a, b, c] of [[0, 1, g], [0, -1, g], [0, 1, -g], [0, -1, -g], [1, g, 0], [-1,
      g, 0], [1, -g, 0], [-1, -g, 0], [g, 0, 1], [-g, 0, 1], [g, 0, -1], [-g, 0, -1]]) { const l = Math.hypot(a, b, c); const yaw = (Math.atan2(a,
        c) * 180) / Math.PI; const pitch = (-Math.asin(b / l) * 180) / Math.PI; k.at([0, r, 0], () => k.sheet("dark", [0, 0, 0], (u, v) => {
          const f = v * TAU; const t = (0.3 * u) / Math.cos((f % (TAU / 5)) - TAU / 10); return [Math.sin(t) * Math.cos(f) * r * 1.003, Math.sin(t) * Math.sin(f) * r * 1.003, Math.cos(t) * r * 1.003]; }, 4, 40,
            [r, r]), { ry: yaw, rx: pitch, order: "YXZ" }); } return k; }
    if (p.form === "rack") { for (const s of [-1, 1]) { k.pipe("legs", [[s * w * 0.48, 0, 0.14], [s * w * 0.48, h, 0], [s * w * 0.48, 0, -0.14]], 0.011, 0.03); for (let i = 0; i < 3; i++) k.tube("legs",
      [[s * w * 0.48, h * (0.1 + i * 0.3), -Math.max(0.075, 0.126 - i * 0.042)], [s * w * 0.48, h * (0.1 + i * 0.3), Math.max(0.075, 0.126 - i * 0.042)]], 0.009); } for (let i = 0; i < 3; i++) {
      const y = h * (0.1 + i * 0.3); for (const z of [-0.07, 0.07]) k.tube("legs", [[-w * 0.48, y, z], [w * 0.48, y, z]],
        0.009); for (let j = 0; j < 3; j++) k.ball(["main", "accent", "ivory", "pipeblue"][(i + j) % 4], [-w * 0.3 + j * w * 0.3, y + 0.0065 + Math.sqrt(Math.max(0, Math.min(0.12, w * 0.145) ** 2 - 0.07 ** 2)),
          0], Math.min(0.12, w * 0.145), { sides: 48, rows: 30 }); } return k; }
    k.ball("main", [0, r, 0], r, { sides: 64, rows: 40 });
    for (const y of [0.55, 1, 1.45]) k.tube("rubber", ellipse(r * Math.sqrt(1 - (y - 1) ** 2), r * Math.sqrt(1 - (y - 1) ** 2), 60).map(([x, z]) => [x, r * y, z]), r * 0.03, { closed: true, sides: 8 });
  },
  /** Лыжи, сноуборд, скейт, сапборд, доска для серфинга, ракетки, клюшки. */
  boards(k, { w, d, h }, p) {
    if (p.form === "skate") {
      k.sheet("main", [0, h * 0.62, 0], (u, v) => { const x = u * 2 - 1; const kick = Math.max(0, Math.abs(x) - 0.66) ** 1.4 * h * 1.9; const e = Math.sqrt(Math.max(0, 1 - (Math.max(0,
        Math.abs(x) - 0.78) / 0.22) ** 2)); return [x * w * 0.5, kick + 0.008 * (v * 2 - 1) ** 2, (0.5 - v) * d * e]; }, 48, 8, [w, d]);
      k.sheet("dark", [0, h * 0.62 + 0.009, 0], (u, v) => { const x = u * 2 - 1; const kick = Math.max(0, Math.abs(x) - 0.66) ** 1.4 * h * 1.9; const e = Math.sqrt(Math.max(0, 1 - (Math.max(0,
        Math.abs(x) - 0.78) / 0.22) ** 2)); return [x * w * 0.498, kick + 0.008 * (v * 2 - 1) ** 2, (0.5 - v) * d * e * 0.99]; }, 48, 8, [w, d]);
      for (const x of [-0.29, 0.29]) { k.box("metal", [x * w, h * 0.5, 0], [0.08, h * 0.12, 0.055], 0.004); k.tube("metal", [[x * w, h * 0.27, -d * 0.44], [x * w, h * 0.27, d * 0.44]], 0.009); k.box("metal",
        [x * w, h * 0.27, 0], [0.034, h * 0.26, 0.05], 0.006); for (const s of [-1, 1]) { k.cyl("accent", [x * w, h * 0.27, s * d * 0.4 - 0.016], h * 0.27, 0.032, { ...Z, sides: 40,
          bevel: 0.004 }); k.cyl("metal", [x * w, h * 0.27, s * d * 0.4 - 0.017], h * 0.1, 0.034, { ...Z, sides: 20 }); } }
      return k;
    }
    if (p.form === "ski") {
      for (const s of [-1, 1]) k.at([s * w * 0.24, 0, 0], () => { k.sheet("main", [0, 0, 0], (u, v) => { const tip = Math.max(0,
        u - 0.86) / 0.14; return [(v - 0.5) * 0.085 * (1 - tip ** 3 * 0.9) * (1 + 0.2 * (2 * u - 1) ** 2), u * h, -d * 0.3 + tip ** 2 * 0.09]; }, 60, 4, [h, 0.08]); k.sheet("dark", [0, 0, -0.006], (u, v) => {
          const tip = Math.max(0, u - 0.86) / 0.14; return [(0.5 - v) * 0.085 * (1 - tip ** 3 * 0.9) * (1 + 0.2 * (2 * u - 1) ** 2), u * h, -d * 0.3 + tip ** 2 * 0.09]; }, 60, 4, [h, 0.08]); for (const [y,
            l] of [[0.4, 0.1], [0.56, 0.08]]) { k.box("dark", [0, h * y, -d * 0.3 + 0.022], [0.07, l, 0.045], 0.01); k.box("accent", [0, h * y + l * 0.3, -d * 0.3 + 0.046], [0.05, l * 0.4, 0.02], 0.004); } });
      for (const s of [-1, 1]) { k.tube("metal", [[s * w * 0.44, 0, d * 0.1], [s * w * 0.44, h * 0.74, d * 0.04]], 0.0075); k.cyl("rubber", [s * w * 0.44, h * 0.66, d * 0.046], 0.0155, h * 0.09, {
        sides: 20 }); k.tube("dark", ellipse(0.034, 0.034, 28).map(([a, b]) => [s * w * 0.44 + a, 0.07, d * 0.095 + b]), 0.003, { closed: true, sides: 7 }); for (let i = 0; i < 3; i++) k.at([s * w * 0.44,
          0.0685, d * 0.095], () => k.box("dark", [0, 0, 0], [0.066, 0.003, 0.006], 0.0008), { ry: i * 60 }); }
      return k;
    }
    if (p.form === "racket") { for (const s of [-1, 1]) k.at([s * w * 0.24, 0, 0], () => { const a = w * 0.21; const b = h * 0.24; const y = h - b - 0.01; k.tube("main", ellipse(a, b, 72).map(([x, q]) => [x,
      y + q, 0]), 0.0085, { closed: true, sides: 14 }); for (let i = -7; i < 8; i++) { const x = (i / 8) * a; const q = b * Math.sqrt(1 - (x / a) ** 2); k.tube("plate", [[x, y - q, 0], [x, y + q, 0]], 0.0006, {
        sides: 4 }); } for (let i = -9; i < 10; i++) { const q = (i / 10) * b; const x = a * Math.sqrt(1 - (q / b) ** 2); k.tube("plate", [[-x, y + q, 0.0008], [x, y + q, 0.0008]], 0.0006, {
          sides: 4 }); } for (const q of [-1, 1]) k.curve("main", [[q * a * 0.62, y - b * 0.78, 0], [q * a * 0.2, y - b * 1.24, 0], [0, h * 0.34, 0]], 0.0075, { sides: 12 }); k.tube("rubber", [[0, 0, 0], [0,
            h * 0.35, 0]], 0.0155, { sides: 8 }); }); k.ball("uiamber", [0, 0.033, d * 0.36], 0.033, { sides: 32, rows: 20 }); return k; }
    // Сноуборд, сап и сёрф: доска по силуэту стоит на торце.
    const nose = p.form === "surf" ? 1.7 : p.form === "sup" ? 1.25 : 0.55;
    const edge = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * TAU; const y = Math.sin(a); return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (y > 0 ? nose * 0.62 : 0.42) * w * 0.5, y * h * 0.5]; });
    const t = p.form === "sup" ? 0.12 : p.form === "surf" ? 0.055 : 0.014;
    k.at([0, h / 2, -t / 2], () => k.slab("main", [0, 0, 0], edge, t, { ...Z, r: t * 0.4, steps: 5 }));
    k.box("accent", [0, h * 0.2, t / 2 + 0.0004], [w * 0.1, h * 0.6, 0.001], 0);
    if (p.form === "sup" || p.form === "surf") { k.slab("dark", [0, h * 0.42, t / 2 - 0.0006], roundedRect(w * 0.72, h * 0.44, 0.06), 0.003, { ...Z, r: 0.001 }); for (const x of p.form === "surf" ? [-0.2, 0,
      0.2] : [0]) k.at([x * w, h * 0.1, -t / 2], () => k.box("dark", [0, 0, -0.05], [0.005, 0.12, 0.1], 0.002)); }
    else for (const y of [0.34, 0.62]) { k.slab("dark", [0, h * y, t / 2], ellipse(0.12, 0.05), 0.024, { ...Z, r: 0.006 }); k.at([0, h * y, t / 2 + 0.04], () => { k.box("dark", [0, -0.05, 0.03], [0.2, 0.1,
      0.01], 0.006); for (const s of [-1, 1]) k.box("dark", [s * 0.096, -0.055, 0.004], [0.012, 0.11, 0.05], 0.004); k.pipe("accent", [[-0.1, -0.05, -0.02], [-0.1, 0, 0.05], [0.1, 0, 0.05], [0.1, 0.05, -0.02]],
        0.012, 0.03, { flat: 0.4 }); }); }
    return k;
  },
  /** Турник, брусья, скакалка с резинками, ролик, степ-платформа, балансборд, беговел для пресса. */
  gear(k, { w, d, h }, p) {
    if (p.form === "pullup") { k.box("main", [0, h * 0.2, -d / 2 + 0.006], [w * 0.62, h * 0.6, 0.012], 0.003); for (const s of [-1, 1]) { k.pipe("main", [[s * w * 0.26, h * 0.3, -d / 2], [s * w * 0.26, h * 0.86,
      d * 0.34], [s * w * 0.26, h * 0.86, d * 0.36]], 0.016, 0.03); k.tube("main", [[s * w * 0.26, h * 0.8, -d / 2], [s * w * 0.26, h * 0.86, d * 0.34]], 0.016); k.tube("rubber", [[s * w * 0.3, h * 0.86,
        d * 0.36], [s * w * 0.5, h * 0.8, d * 0.4]], 0.0195, { sides: 24 }); k.tube("rubber", [[s * w * 0.14, h * 0.86, d * 0.1], [s * w * 0.14, h * 0.86, d * 0.5]], 0.0185); } return k.tube("main", [[-w * 0.5,
          h * 0.86, d * 0.36], [w * 0.5, h * 0.86, d * 0.36]], 0.0165, { sides: 24 }); }
    if (p.form === "step") { k.slab("main", [0, h * 0.55, 0], roundedRect(w, d, 0.05), h * 0.45, { r: 0.012 }); k.slab("rubber", [0, h, 0], roundedRect(w * 0.94, d * 0.88, 0.04), 0.004, {
      r: 0.001 }); for (let i = 0; i < 26; i++) k.box("dark", [-w * 0.44 + (i * w * 0.88) / 25, h + 0.004, 0], [0.007, 0.0016, d * 0.8], 0.0005); for (const s of [-1, 1]) k.slab("accent", [s * w * 0.34, 0, 0],
        roundedRect(w * 0.26, d * 0.94, 0.05), h * 0.55, { r: 0.01 }); return k; }
    if (p.form === "wheel") { k.lathe("main", [-0.03, h / 2, 0], [[0.01, 0], [h * 0.36, 0], [h * 0.48, 0.006], [h * 0.5, 0.02], [h * 0.5, 0.04], [h * 0.48, 0.054], [h * 0.36, 0.06], [0.01, 0.06]], { ...X,
      sides: 64 }); k.tube("metal", [[-w / 2, h / 2, 0], [w / 2, h / 2, 0]], 0.01); return [-1, 1].forEach((s) => k.cyl("rubber", [s > 0 ? w * 0.22 : -w / 2, h / 2, 0], 0.0165, w * 0.28, { ...X, sides: 24,
        bevel: 0.004 })); }
    if (p.form === "bands") { k.cyl("metal", [0, h * 0.85 - 0.011, -d / 2], 0.0095, d * 0.94, { ...Z, sides: 20 }); k.cyl("metal", [0, h * 0.85 - 0.011, -d / 2], 0.03, 0.006, { ...Z,
      sides: 32 }); for (let i = 0; i < 5; i++) k.tube(["main", "accent", "pipeblue", "leaf", "uiamber"][i], roundedRect(w * 0.9, h * 0.8 - i * 0.02, 0.03).map(([x, y]) => [x, h * 0.45 + i * 0.01 + y,
      (i - 2) * d * 0.17]), 0.008, { closed: true, sides: 12, flat: 0.35 }); return k; }
    if (p.form === "rope") { k.tube("main", Array.from({ length: 220 }, (_, i) => { const a = i * 0.17; return [Math.cos(a) * w * (0.4 - 0.05 * Math.sin(i * 0.05)), 0.006 + i * 0.00012,
      Math.sin(a) * d * (0.36 + 0.04 * Math.cos(i * 0.043))]; }), 0.0034, { sides: 8 }); return [-1, 1].forEach((s) => k.tube("accent", [[s * w * 0.12, 0.042, -d * 0.1], [s * w * 0.12 + 0.03, 0.03, d * 0.34]],
        0.0135, { sides: 20 })); }
    if (p.form === "roller") { k.lathe("main", [-w / 2, h / 2, 0], [[h * 0.3, 0], [h * 0.48, 0], [h * 0.5, 0.004], [h * 0.5, w - 0.004], [h * 0.48, w], [h * 0.3, w], [h * 0.3, 0]], { ...X,
      sides: 56 }); for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) k.at([-w * 0.44 + (i * w * 0.88) / 8, h / 2, 0], () => k.box("main", [0, h * 0.47, 0], [w * 0.075, h * 0.05, h * 0.14], 0.005), {
        rx: j * 30 + (i % 2) * 15 }); return k; }
    if (p.form === "mats") { for (let i = 0; i < 3; i++) k.at([(i - 1) * w * 0.32, 0, 0], () => { k.tube(["main", "accent", "pipeblue"][i], Array.from({ length: 160 }, (_, j) => {
      const a = j * 0.2; const r = w * (0.02 + 0.13 * (j / 160)); return [Math.cos(a) * r, h / 2, Math.sin(a) * r]; }), 0.0022, { sides: 4, flat: 1 }); k.lathe(["main", "accent", "pipeblue"][i], [0, 0, 0],
        [[w * 0.02, 0], [w * 0.15, 0], [w * 0.15, h], [w * 0.02, h], [w * 0.02, 0]], { sides: 44 }); for (const y of [0.24, 0.76]) k.tube("dark", ellipse(w * 0.151, w * 0.151, 40).map(([x, z]) => [x, h * y, z]),
          0.004, { closed: true, sides: 6, flat: 2.4 }); }); return k.box("legs", [0, 0, 0], [w, 0.012, d], 0.002); }
    // Балансборд на валике.
    k.cyl("accent", [0, h * 0.42, -d * 0.4], h * 0.42, d * 0.8, { ...Z, sides: 48 });
    return k.at([0, h * 0.84, 0], () => { k.slab("main", [0, 0, 0], roundedRect(w, d, d * 0.42), 0.014, { r: 0.004 }); k.slab("dark", [0, 0.0135, 0], roundedRect(w * 0.9, d * 0.86, d * 0.36), 0.0014, {
      r: 0.0005 }); }, { rz: 7 });
  },
  /** Силовая станция: стойка с блоками, стек грузов, сиденье. */
  station(k, { w, d, h }, p) {
    const stack = p.n ?? 14;
    if (p.dumbbells) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.at([s * w * 0.42, 0.3 + i * 0.22, -d * 0.12], () => { k.box("legs", [0, -0.024, -d * 0.09], [0.03, 0.012, d * 0.18 + 0.05],
      0.002); const up = 0.0238 + i * 0.0052; k.cyl("metal", [0, up, -0.06], 0.013, 0.12, { ...Z,
      sides: 20 }); for (const q of [-0.09, 0.05]) k.cyl("rubber", [0, up, q], 0.042 + i * 0.006, 0.04, { ...Z, sides: 6 }); k.box("legs", [0, -0.024, 0], [0.08, 0.012, 0.26], 0.002); });
    k.box("legs", [0, 0.95, -d * 0.18], [0.24, 0.04, d * 0.26], 0.004); k.box("legs", [0, 0.34, d * 0.34], [0.05, 0.05, d * 0.2], 0.004); k.box("legs", [0, 0.33, d * 0.44], [0.05, 0.32, 0.05], 0.004);
    if (p.mirror) for (const y of [0.55, 0.82]) k.box("legs", [0, h * y, -d * 0.3], [w * 0.84, 0.03, 0.03], 0.003);
    if (p.mirror) k.box("dark", [0, h * 0.52, -d * 0.3 + 0.0175], [0.3, h * 0.36, 0.006], 0.002);
    for (const s of [-1, 1]) k.box("legs", [s * w * 0.42, 0, -d * 0.3], [0.06, h, 0.06], 0.004);
    k.box("legs", [0, h - 0.06, 0], [0.07, 0.06, d * 0.7], 0.004); k.box("legs", [0, h - 0.06, -d * 0.3], [w * 0.9, 0.06, 0.06], 0.004); k.box("legs", [0, 0, 0], [0.07, 0.05, d], 0.004); k.box("legs", [0, 0,
      -d * 0.3], [w, 0.05, 0.07], 0.004);
    for (let i = 0; i < stack; i++) { k.box("main", [0, 0.07 + i * 0.046, -d * 0.3], [0.3, 0.04, 0.12], 0.003); k.box("plate", [0, 0.08 + i * 0.046, -d * 0.3 + 0.0605], [0.03, 0.018, 0.001], 0); }
    for (const s of [-1, 1]) k.tube("metal", [[s * 0.1, 0.05, -d * 0.3], [s * 0.1, h - 0.06, -d * 0.3]], 0.0105);
    k.tube("dark", [[0, 0.72, -d * 0.3], [0, h - 0.02, -d * 0.3], [0, h - 0.02, d * 0.3], [0, h * 0.86, d * 0.32]], 0.0035);
    for (const z of [-0.3, 0.3]) k.cyl("accent", [-0.014, h - 0.07, z * d], 0.05, 0.028, { ...X, sides: 36 });
    k.pipe("metal", [[-w * 0.48, h * 0.8, d * 0.32], [-w * 0.3, h * 0.86, d * 0.32], [w * 0.3, h * 0.86, d * 0.32], [w * 0.48, h * 0.8, d * 0.32]], 0.0135, 0.06);
    for (const s of [-1, 1]) k.tube("rubber", [[s * w * 0.48, h * 0.8, d * 0.32], [s * w * 0.34, h * 0.845, d * 0.32]], 0.0165);
    k.box("legs", [0, 0.05, d * 0.24], [0.06, 0.4, 0.06], 0.003); k.cushion("leather", [0, 0.45, d * 0.24], [0.34, 0.07, 0.4], { r: 0.025, puff: [0.006, 0.008, 0.006] }); k.cushion("leather", [0, 0.6,
      -d * 0.02], [0.28, 0.66, 0.07], { r: 0.025, puff: [0.006, 0.006, 0.008] });
    for (const y of [0.62, 0.36]) { k.tube("metal", [[-0.26, y, d * 0.44], [0.26, y, d * 0.44]], 0.011); for (const s of [-1, 1]) k.cyl("leather", [s > 0 ? 0.06 : -0.24, y, d * 0.44], 0.045, 0.18, { ...X,
      sides: 32, bevel: 0.008 }); }
  },
};
export function fitness(k, o, p) {
  (KINDS[p.kind] ?? KINDS.gear)(k, o, p);
}
