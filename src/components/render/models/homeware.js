/** Дом в мелочах: этажерки, манеж, манекен, микрофон и штатив, очиститель воздуха, пазл, кашпо без растения. */
import { ellipse, roundedRect } from "../geometry.js";
import { run } from "./carcass.js";
import { fill } from "./stuff.js";

const TAU = Math.PI * 2;
const Z = { turn: [90, 0, 0] };

/** Разборная тренога: ноги с фиксаторами, распорка. top — высота узла. */
function tripod(k, top, r) {
  k.cyl("dark", [0, top - 0.05, 0], 0.02, 0.06, { sides: 32 });
  k.cyl("dark", [0, top * 0.45, 0], 0.009, top * 0.55, { sides: 20 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + Math.PI / 6;
    const at = (t, off = 0) => [Math.cos(a) * (0.02 + (r - 0.03) * t + off), (top - 0.03) * (1 - t) + 0.012 * t, Math.sin(a) * (0.02 + (r - 0.03) * t + off)];
    k.tube("main", [at(0), at(0.5)], 0.0105); k.tube("metal", [at(0.45), at(0.98)], 0.0075);
    k.tube("dark", [at(0.44), at(0.5)], 0.0145); k.tube("rubber", [at(0.95), at(1)], 0.012);
    k.tube("dark", [[0, top * 0.5, 0], at(0.42)], 0.0045, { sides: 10 });
  }
}
const SHELVES = {
  /** Металлическая рама: четыре стойки, полки с бортиком, раскосы сзади. */
  frame(k, { w, d, h }, n, p) {
    k.legs(w, d, () => { k.box("metal", [0, 0.008, 0], [0.018, h - 0.008, 0.018], 0.002); k.cyl("rubber", [0, 0, 0], 0.012, 0.008, { sides: 24 }); }, 0.009);
    for (let i = 0; i < n; i++) {
      const y = 0.12 + ((h - 0.16) * i) / Math.max(1, n - 1);
      k.box("main", [0, y, 0], [w - 0.036, 0.018, d - 0.004], 0.002, { grain: "x" });
      for (const s of [-1, 1]) k.box("metal", [0, y - 0.012, s * (d / 2 - 0.009)], [w - 0.036, 0.012, 0.014], 0.001);
      if (i < n - 1 || p.rim) k.tube("metal", [[-w / 2 + 0.018, y + 0.07, -d / 2 + 0.009], [w / 2 - 0.018, y + 0.07, -d / 2 + 0.009]], 0.004, { sides: 10 });
    }
    for (const s of [-1, 1]) k.tube("metal", [[s * (w / 2 - 0.018), 0.13, -d / 2 + 0.004], [-s * (w / 2 - 0.018), h - 0.05, -d / 2 + 0.004]], 0.003, { sides: 8 });
    return { x: w - 0.05, z: d - 0.05, top: (i) => 0.138 + ((h - 0.16) * i) / Math.max(1, n - 1) };
  },
  /** Наклонная «лестница» к стене: полки книзу глубже. */
  ladder(k, { w, d, h }, n) {
    for (const s of [-1, 1]) {
      k.tube("main", [[s * (w / 2 - 0.012), 0.012, d / 2 - 0.016], [s * (w / 2 - 0.012), h - 0.012, -d / 2 + 0.016]], 0.014, { sides: 20 });
      k.tube("main", [[s * (w / 2 - 0.012), 0.012, -d / 2 + 0.016], [s * (w / 2 - 0.012), h - 0.012, -d / 2 + 0.016]], 0.012, { sides: 20 });
    }
    const y = (i) => 0.1 + ((h - 0.24) * i) / Math.max(1, n - 1);
    for (let i = 0; i < n; i++) {
      const deep = (d - 0.03) * (1 - y(i) / h) + 0.03;
      k.box("main", [0, y(i), -d / 2 + deep / 2], [w - 0.024, 0.018, deep], 0.002, { grain: "x" });
      k.box("main", [0, y(i) + 0.018, -d / 2 + 0.006], [w - 0.024, 0.03, 0.01], 0.002, { grain: "x" });
    }
    return { x: w - 0.06, z: 0.12, back: -d / 2 + 0.02, top: (i) => y(i) + 0.018 };
  },
  /** Круглые полки на трёх точёных стойках. */
  round(k, { w, d, h }, n) {
    const r = Math.min(w, d) / 2;
    const y = (i) => 0.12 + ((h - 0.2) * i) / Math.max(1, n - 1);
    for (let i = 0; i < n; i++) k.slab("main", [0, y(i), 0], ellipse(r, r, 80), 0.02, { r: 0.006 });
    for (let j = 0; j < 3; j++) {
      const a = (j / 3) * TAU + Math.PI / 2;
      const at = [Math.cos(a) * (r - 0.03), 0, Math.sin(a) * (r - 0.03)];
      k.lathe("legs", at, [[0, 0], [0.008, 0], [0.016, 0.05], [0.011, 0.1], [0.012, 0.12]], { sides: 28, smooth: 3 });
      for (let i = 0; i < n - 1; i++) { const [a0, b0] = [y(i) + 0.02, y(i + 1)]; const long = b0 - a0; k.lathe("legs", [at[0], a0, at[2]], [[0.013, 0], [0.013, 0.012], [0.008, 0.03], [0.014, long * 0.5],
        [0.008, long - 0.03],
        [0.013, long - 0.012], [0.013, long]], { sides: 28, smooth: 3 }); }
      k.lathe("legs", [at[0], y(n - 1) + 0.02, at[2]], [[0.011, 0], [0.007, 0.014], [0.014, 0.032], [0.009, 0.05], [0, 0.056]], { sides: 28, smooth: 3 });
    }
    return { x: r * 1.1, z: r * 0.9, top: (i) => y(i) + 0.02 };
  },
  /** Угловая: полки-четверти в угол стен. */
  corner(k, { w, d, h }, n) {
    const y = (i) => 0.1 + ((h - 0.14) * i) / Math.max(1, n - 1);
    const quarter = [[-w / 2, -d / 2], ...Array.from({ length: 25 }, (_, i) => [-w / 2 + (w - 0.002) * Math.cos((i / 24) * Math.PI * 0.5), -d / 2 + (d - 0.002) * Math.sin((i / 24) * Math.PI * 0.5)])];
    for (let i = 0; i < n; i++) k.slab("main", [0, y(i), 0], quarter, 0.018, { r: 0.003 });
    for (const [x, z] of [[-w / 2 + 0.014, -d / 2 + 0.014], [w / 2 - 0.05, -d / 2 + 0.014], [-w / 2 + 0.014, d / 2 - 0.05]]) k.box("legs", [x, 0, z], [0.022, h, 0.022], 0.003);
    return { x: w * 0.45, z: d * 0.45, mid: [-w * 0.18, -d * 0.18], top: (i) => y(i) + 0.018 };
  },
};
/** Содержимое полок: на каждой своё. */
const vases = (k, { x, y, w, h }) => [[-0.28, 0.9, "accent"], [0, 0.55, "ivory"], [0.24, 0.72, "dark"]].forEach(([q, t, slot]) => {
  const tall = Math.min(0.2, h * 0.85) * t;
  const r = Math.min(0.045, w * 0.1);
  k.lathe(slot, [x + q * w, y, 0], [[0, 0], [r * 0.6, 0], [r, tall * 0.35], [r * 0.45, tall * 0.8], [r * 0.6, tall], [r * 0.5, tall], [r * 0.36, tall * 0.8]], { sides: 36, smooth: 3 });
});
const STUFF = ["boxes", "books", "vases", "books", "vases"];

const KINDS = {
  etagere(k, o, p) {
    const n = p.n ?? 4;
    const zone = (SHELVES[p.form] ?? SHELVES.frame)(k, o, n, p);
    if (p.filled === false) return;
    const pitch = n > 1 ? zone.top(1) - zone.top(0) - 0.03 : 0.3;
    for (let i = 0; i < n; i++) {
      const [x, z] = zone.mid ?? [0, zone.back === undefined ? 0 : zone.back + zone.z / 2];
      k.at([x, 0, z], () => {
        const box = { x: 0, y: zone.top(i), z: 0, w: zone.x, h: Math.min(0.3, pitch), d: zone.z };
        if (STUFF[i % STUFF.length] === "vases") vases(k, box);
        else fill(k, STUFF[i % STUFF.length], box, i);
      });
    }
  },
  /** Манеж: сетка или прутья, мягкий борт, матрас, калитка на молнии. */
  playpen(k, { w, d, h }, p) {
    const bars = p.form === "bars";
    k.slab("accent", [0, 0.05, 0], roundedRect(w - 0.06, d - 0.06, 0.05), 0.04, { r: 0.012 });
    k.legs(w, d, () => { k.cyl("legs", [0, 0.012, 0], 0.019, h - 0.012, { sides: 28 }); k.cyl("rubber", [0, 0, 0], 0.024, 0.014, { sides: 28 }); }, 0.024);
    const sides = [[0, w, d / 2 - 0.024], [180, w, d / 2 - 0.024], [90, d, w / 2 - 0.024], [270, d, w / 2 - 0.024]];
    sides.forEach(([turn, long, off], i) => k.at([0, 0, 0], () => {
      const inner = long - 0.086;
      if (bars) {
        k.box("legs", [0, h - 0.045, off], [inner + 0.02, 0.04, 0.022], 0.008, { steps: 3, grain: "x" }); k.box("legs", [0, 0.045, off], [inner + 0.02, 0.04, 0.022], 0.006, { grain: "x" });
        for (let n = Math.round(inner / 0.075), j = 0; j < n; j++) k.cyl("legs", [-inner / 2 + (inner * (j + 0.5)) / n, 0.08, off], 0.0075, h - 0.12, { sides: 18 });
        return;
      }
      k.cushion("main", [0, h - 0.07, off], [inner + 0.03, 0.07, 0.045], { r: 0.02 });
      k.box("main", [0, 0.03, off], [inner + 0.02, 0.1, 0.014], 0.005);
      k.box("net", [0, 0.13, off], [inner + 0.02, h - 0.2, 0.0014], 0);
      if (i === 0 && p.gate !== false) { k.pipe("dark", [[-inner * 0.22, 0.13, off + 0.006], [-inner * 0.22, h * 0.66, off + 0.006], [inner * 0.22, h * 0.66, off + 0.006], [inner * 0.22, 0.13, off + 0.006]],
        0.0036, 0.05);
        k.box("metal", [inner * 0.22, 0.15, off + 0.011], [0.008, 0.03, 0.004], 0.0015); }
    }, { ry: turn }));
    if (p.toys !== false) {
      for (const [x, z, slot] of [[-0.2, 0.1, "pipered"], [-0.12, 0.2, "pipeblue"], [-0.24, 0.24, "leaf"]]) k.at([x * w * 1.4, 0.09, z * d], () => k.box(slot, [0, 0, 0], [0.06, 0.06, 0.06], 0.006, { steps: 3 }),
        { ry: x * 160 });
      k.ball("bloom", [w * 0.2, 0.09 + 0.075, -d * 0.12], 0.075);
    }
  },
  /** Портновский манекен: торс на точёной стойке. */
  mannequin(k, { w, h, d }, p) {
    const foot = h * 0.5;
    const t = h * 0.44;
    const half = p.form === "male" ? [[0, 0.3], [0.03, 0.36], [0.2, 0.42], [0.42, 0.41], [0.62, 0.47], [0.78, 0.5], [0.88, 0.44], [0.94, 0.2], [0.98, 0.14], [1, 0.13]] : [[0, 0.38], [0.03, 0.44], [0.14, 0.48],
      [0.36, 0.33], [0.42, 0.32], [0.6,
      0.43], [0.72, 0.44], [0.84, 0.42], [0.92, 0.2], [0.97, 0.13], [1, 0.12]];
    k.lathe("main", [0, foot, 0], [[0, 0], ...half.map(([y, r]) => [r * w, y * t])], { sides: 72, sz: d / w, smooth: 6 });
    if (p.form !== "male") for (const s of [-1, 1]) k.ball("main", [s * w * 0.2, foot + t * 0.66, d * 0.3], [w * 0.17, t * 0.12, d * 0.2]);
    k.lathe("legs", [0, foot + t, 0], [[w * 0.12, 0], [w * 0.13, 0.008], [w * 0.05, 0.022], [w * 0.075, 0.045], [0, 0.066]], { sides: 36, smooth: 2 });
    for (const s of [-1, 1]) k.cyl("legs", [s * w * 0.405, foot + t * 0.83, 0], w * 0.09, 0.008, { turn: [0, 0, 90 * -s], sides: 36 });
    k.lathe("legs", [0, foot * 0.24, 0], [[0.03, 0], [0.03, 0.03], [0.016, 0.06], [0.024, foot * 0.2], [0.015, foot * 0.4], [0.017, foot * 0.76]], { sides: 32, smooth: 3 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + Math.PI / 2; k.curve("legs", [[0, foot * 0.28, 0], [Math.cos(a) * w * 0.28, foot * 0.2, Math.sin(a) * w * 0.28], [Math.cos(a) * w * 0.52, 0.014,
      Math.sin(a) * w * 0.52]], (q) => 0.017 - q * 0.004,
      { sides: 18 }); }
    if (p.tape !== false) { k.curve("lid", [[-w * 0.24, foot + t * 0.5, d * 0.42], [-w * 0.2, foot + t * 0.76, d * 0.48], [-w * 0.13, foot + t * 0.94, d * 0.12]], 0.004, { flat: 2, sides: 8 }); }
  },
  /** Микрофон: настольный, на пантографе или на стойке. */
  mic(k, { w, h }, p) {
    const head = (at, turn) => k.at(at, () => {
      k.lathe("main", [0, -0.16, 0], [[0, 0], [0.022, 0], [0.024, 0.004], [0.026, 0.1], [0.026, 0.104]], { sides: 48 });
      k.lathe("mesh", [0, -0.056, 0], [[0.0255, 0], [0.0275, 0.004], [0.0275, 0.05], [0.02, 0.066], [0, 0.072]], { sides: 48, smooth: 3 });
      for (let i = 0; i < 6; i++) k.tube("metal", ellipse(0.0278, 0.0278, 48).map(([a, b]) => [a, -0.05 + i * 0.009, b]), 0.0006, { closed: true, sides: 5 });
      k.lathe("metal", [0, -0.062, 0], [[0.026, 0], [0.029, 0.001], [0.029, 0.007], [0.026, 0.008]], { sides: 48 });
      k.cyl("glowblue", [0, -0.09, 0.0245], 0.0022, 0.002, { ...Z, sides: 16 });
    }, turn);
    if (p.form === "boom") {
      k.box("dark", [-w / 2 + 0.03, 0, 0], [0.05, 0.05, 0.05], 0.006);
      const [a, b, c] = [[-w / 2 + 0.03, 0.05, 0], [-w * 0.1, h * 0.92, 0], [w / 2 - 0.04, h * 0.72, 0]];
      for (const [q, r] of [[a, b], [b, c]]) for (const z of [-0.011, 0.011]) k.tube("metal", [[...q.slice(0, 2), z], [...r.slice(0, 2), z]], 0.0055, { sides: 14 });
      for (const q of [a, b, c]) k.cyl("dark", [q[0], q[1], -0.018], 0.016, 0.036, { ...Z, sides: 28 });
      k.tube("cord", [a, [-w * 0.14, h * 0.96, 0.02], [b[0], b[1] + 0.02, 0.02], [c[0], c[1] + 0.014, 0.02]], 0.0024, { sides: 8 });
      return head([c[0], c[1] - 0.016, 0], { rz: 180 });
    }
    const floor = p.form === "stand";
    k.lathe("dark", [0, 0, 0], [[0, 0], [w / 2, 0], [w / 2, 0.008], [w * 0.44, 0.016], [0.016, 0.02], [0, 0.0205]], { sides: 56 });
    k.cyl("metal", [0, 0.018, 0], floor ? 0.011 : 0.007, h - 0.21, { sides: 24 });
    if (floor) { k.cyl("dark", [0, h * 0.52, 0], 0.017, 0.07, { sides: 28 }); k.cyl("metal", [0, h * 0.5, 0], 0.0085, h * 0.5 - 0.18, { sides: 20 }); }
    k.cyl("dark", [0, h - 0.205, 0], 0.014, 0.024, { sides: 24 });
    if (p.filter) { k.tube("dark", ellipse(0.07, 0.07, 56).map(([x, y]) => [x, h - 0.09 + y, 0.08]), 0.004, { closed: true }); k.cyl("mesh", [0, h - 0.09, 0.0795], 0.068, 0.001, { ...Z,
      sides: 48 }); k.curve("dark", [[0, h - 0.2, 0.01], [0.05, h - 0.2,
      0.05], [0.05, h - 0.14, 0.08]], 0.003); }
    return head([0, h - 0.018, 0]);
  },
  /** Штатив: телефон, камера, лазерный уровень или кольцевая лампа. */
  tripod(k, { w, h }, p) {
    const head = { camera: 0.17, ring: 0.42, level: 0.13 }[p.load] ?? 0.18;
    const top = h - Math.min(head, h * 0.4);
    tripod(k, top, w / 2);
    const y = top + 0.01;
    if (p.load === "camera") {
      k.box("dark", [0, y, 0], [0.05, 0.03, 0.05], 0.006); k.box("dark", [0, y + 0.03, 0], [0.13, 0.085, 0.05], 0.01, { steps: 3 }); k.box("dark", [0, y + 0.115, 0], [0.05, 0.025, 0.045], 0.008); k.box("dark",
        [0.05, y + 0.03, 0.02], [0.03, 0.08, 0.04],
        0.01); k.cyl("dark", [0, y + 0.072, 0.02], 0.036, 0.075, { ...Z, sides: 48 }); for (const q of [0.03, 0.05, 0.07]) k.cyl("rubber", [0, y + 0.072, 0.02 + q], 0.0375, 0.012, { ...Z,
          sides: 48 }); k.cyl("blackglass", [0, y + 0.072, 0.0952], 0.029, 0.002, {
        ...Z, sides: 40 }); k.cyl("metal", [-0.045, y + 0.115, 0], 0.009, 0.007, { sides: 28 }); k.tube("dark", [[0.02, y + 0.01, -0.02], [0.05, y - 0.05, -0.16]], 0.006);
    } else if (p.load === "ring") {
      const r = Math.min(head * 0.42, w * 0.45);
      k.tube("glow", ellipse(r, r, 80).map(([a, b]) => [a, y + r + 0.02 + b, 0.006]), 0.013, { closed: true, sides: 16 }); k.tube("dark", ellipse(r, r, 80).map(([a, b]) => [a, y + r + 0.02 + b, -0.006]), 0.016,
        { closed: true, sides: 16 });
      k.box("dark", [0, y + r - 0.05, 0.002], [0.075, 0.155, 0.009], 0.004); k.tube("dark", [[0, y, 0], [0, y + r - 0.04, 0]], 0.006); k.light([0, y + r, 0.05], { power: 900, kelvin: 4500 });
    } else if (p.load === "level") {
      k.box("main", [0, y, 0], [0.075, 0.085, 0.095], 0.014, { steps: 4 }); k.lathe("dark", [0, y + 0.085, 0], [[0.03, 0], [0.032, 0.004], [0.028, 0.03], [0, 0.034]], { sides: 36 }); k.box("blackglass", [0,
        y + 0.02, 0.0476], [0.04, 0.045, 0.002], 0.001);
      k.cyl("glowred", [0, y + 0.042, 0.049], 0.004, 0.002, { ...Z, sides: 20 }); for (const s of [-1, 1]) k.box("rubber", [s * 0.036, y, 0], [0.008, 0.085, 0.08], 0.003);
    } else {
      k.box("dark", [0, y, 0], [0.03, 0.03, 0.03], 0.004); k.box("dark", [0, y + 0.03, -0.004], [0.026, 0.12, 0.008], 0.003); for (const v of [0.03, 0.142]) k.box("rubber", [0, y + v, 0.004], [0.05, 0.012,
        0.026], 0.004);
      k.box("dark", [0, y + 0.05, 0.006], [0.15, 0.078, 0.008], 0.005, { steps: 3 }); k.box("ui", [0, y + 0.053, 0.0102], [0.142, 0.072, 0.0006], 0.0003);
    }
  },
  /** Очиститель воздуха: башня или куб с решёткой, фильтром и индикатором качества. */
  purifier(k, { w, d, h }, p) {
    const tower = p.form !== "cube";
    const r = Math.min(w, d) / 2;
    if (tower) k.lathe("main", [0, 0.008, 0], [[0, 0], [r * 0.94, 0], [r, 0.012], [r, h - 0.05], [r * 0.95, h - 0.02], [r * 0.86, h - 0.008]], { sides: 80 }); else k.slab("main", [0, 0.008, 0], roundedRect(w, d,
      0.03), h - 0.02, { r: 0.008 });
    k.cyl("rubber", [0, 0, 0], r * 0.8, 0.01, { sides: 48 });
    if (tower) for (let row = 0; row < 15; row++) for (let n = 40, i = 0; i < n; i++) { const a = ((i + (row % 2) / 2) / n) * TAU; k.at([Math.cos(a) * r, h * (0.1 + row * 0.032), Math.sin(a) * r],
      () => k.cyl("dark", [0, 0, -0.0006], r * 0.028, 0.0012, { ...Z, sides: 8, bevel: 0 }),
      { ry: 90 - (a * 180) / Math.PI }); }
    else for (let i = 0; i < 14; i++) for (const s of [-1, 1]) k.box("dark", [s * (w / 2), h * (0.1 + i * 0.042), 0], [0.002, h * 0.018, d * 0.72], 0.0006);
    const top = tower ? h - 0.03 : h - 0.012;
    k.cyl("dark", [0, top - 0.01, 0], tower ? r * 0.96 : r * 0.84, 0.012, { sides: 64 });
    k.moves(run({ kind: "spin", axis: "y", speed: 9 }), [0, top + 0.002, 0], () => { for (let i = 0; i < 7; i++) k.at([0, 0, 0], () => k.box("dark", [0, 0, r * 0.42], [r * 0.26, 0.002, r * 0.7], 0.0005, {
      turn: [0, 0, 20] }), { ry: (i * 360) / 7 }); });
    for (let i = 1; i <= 7; i++) k.tube("main", ellipse(r * 0.115 * i, r * 0.115 * i, 72).map(([a, b]) => [a, h - 0.006, b]), 0.0014, { closed: true, sides: 6 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.tube("main", [[Math.cos(a) * r * 0.1, h - 0.006, Math.sin(a) * r * 0.1], [Math.cos(a) * r * 0.89, h - 0.004, Math.sin(a) * r * 0.89]], 0.0014, {
      sides: 6 }); }
    k.cyl("main", [0, h - 0.008, 0], r * 0.2, 0.006, { sides: 40 });
    const face = tower ? r : d / 2;
    k.cyl("screen", [0, h * 0.76, face - (tower ? 0.0015 : 0.001)], 0.03, 0.004, { ...Z, sides: 48 });
    k.tube("uiteal", ellipse(0.034, 0.034, 56).map(([a, b]) => [a, h * 0.76 + b, face + (tower ? 0.0008 : 0.002)]), 0.0014, { closed: true, sides: 8 });
    k.pipe("cord", [[0, 0.02, -face + 0.004], [0, 0.012, -face - 0.06], [w * 0.4, 0.006, -face - 0.09]], 0.003, 0.02);
  },
  /** Пазл: собранное поле с пустотой и горсть деталей рядом. */
  puzzle(k, { w, d }, p) {
    const [nx, nz] = [Math.max(4, Math.round(w / 0.05)), Math.max(3, Math.round(d / 0.05))];
    const [a, b] = [(w - 0.04) / nx, (d - 0.04) / nz];
    const tone = (i, j) => (j < nz * 0.35 ? "uisky" : j < nz * 0.55 + Math.sin(i) * 0.8 ? "leaf" : ["main", "accent", "ivory"][(i * 7 + j * 3) % 3]);
    if (p.mat !== false) k.slab("dark", [0, 0, 0], roundedRect(w, d, 0.008), 0.003, { r: 0.001 });
    const y = 0.0032;
    const piece = (slot, x, z, i, j) => {
      k.box(slot, [x, y, z], [a - 0.0008, 0.0024, b - 0.0008], 0.0004);
      if (i < nx - 1) k.cyl(slot, [x + a * 0.5 + a * 0.08, y, z], a * 0.13, 0.00245, { sides: 14, bevel: 0.0003 });
      if (j < nz - 1) k.cyl(slot, [x, y, z + b * 0.58], b * 0.13, 0.00245, { sides: 14, bevel: 0.0003 });
    };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (!(p.whole ? false : i + j > nx + nz - 5)) piece(tone(i, j), -w / 2 + 0.02 + a * (i + 0.5), -d / 2 + 0.02 + b * (j + 0.5), i, j);
    if (!p.whole) for (let i = 0; i < 5; i++) k.at([w / 2 - 0.05 - (i % 3) * 0.045, 0, d / 2 - 0.045 - Math.floor(i / 3) * 0.05], () => piece(tone(i, i + 2), 0, 0, 0, 0), { ry: 37 + i * 61 });
  },
  /** Кашпо без растения: напольное, подвесное на кашпо-макраме, настенное, на балконный борт. */
  planter(k, { w, d, h }, p) {
    const soil = (y, sx, sz) => k.slab("soil", [0, y, 0], ellipse(sx, sz, 48), 0.004, { r: 0.001 });
    if (p.form === "cube") {
      const t = 0.014;
      for (const s of [-1, 1]) { k.box("main", [0, 0, s * (d / 2 - t / 2)], [w, h, t], 0.003, { grain: "x" }); k.box("main", [s * (w / 2 - t / 2), 0, 0], [t, h, d - t * 2], 0.003); }
      return k.box("soil", [0, 0.004, 0], [w - t * 2, h * 0.86, d - t * 2], 0);
    }
    if (p.form === "hanging") {
      const [r, tall] = [w / 2, Math.min(h * 0.32, w * 0.8)];
      k.lathe("main", [0, 0.06, 0], [[0, 0], [r * 0.6, 0], [r * 0.92, tall * 0.4], [r * 0.96, tall * 0.7], [r * 0.86, tall], [r * 0.78, tall], [r * 0.78, tall * 0.86]], { sides: 64,
        smooth: 3 }); soil(0.06 + tall * 0.84, r * 0.79, r * 0.79);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; const c = [Math.cos(a), Math.sin(a)]; k.curve("rope", [[0, 0.05, 0], [c[0] * r * 0.7, 0.07, c[1] * r * 0.7], [c[0] * r * 1.0, 0.06 + tall * 0.6,
        c[1] * r * 1.0], [c[0] * r * 0.7, 0.06 + tall * 1.6, c[1] * r * 0.7], [0, h - 0.04, 0]],
        0.0036, { sides: 8 }); k.ball("legs", [c[0] * r * 0.72, 0.06 + tall * 1.58, c[1] * r * 0.72], 0.009); }
      k.ball("rope", [0, 0.045, 0], [0.016, 0.014, 0.016]); for (let i = 0; i < 10; i++) k.tube("rope", [[0, 0.045, 0], [Math.cos(i * 2.4) * 0.016, 0, Math.sin(i * 2.4) * 0.016]], 0.0016, { sides: 5 });
      return k.tube("metal", ellipse(0.018, 0.018, 36).map(([a, b]) => [a, h - 0.022 + b, 0]), 0.003, { closed: true });
    }
    if (p.form === "wall") {
      const half = Array.from({ length: 33 }, (_, i) => [Math.cos((i / 32) * Math.PI) * (w / 2), Math.sin((i / 32) * Math.PI) * d - d / 2]);
      k.sheet("main", [0, 0, 0], (u, v) => { const a = (1 - v) * Math.PI; const q = Math.sin(Math.PI * 0.5 * Math.min(1, u * 1.15)) ** 0.7; return [Math.cos(a) * (w / 2) * q, h * u,
        -d / 2 + Math.sin(a) * d * q]; }, 24, 40, [h, w * 1.5]);
      k.slab("main", [0, h - 0.006, 0], half, 0.006, { r: 0.002 });
      return k.slab("soil", [0, h - 0.0055, 0], half.map(([x, z]) => [x * 0.9, -d / 2 + (z + d / 2) * 0.88 + 0.004]), 0.006, { r: 0.001 });
    }
    const r = w / 2;
    const lift = p.legs ? h * 0.32 : 0;
    const profile = p.form === "bowl" ? [[0, 0], [r * 0.4, 0], [r * 0.95, (h - lift) * 0.6], [r, h - lift], [r * 0.93, h - lift], [r * 0.9, (h - lift) * 0.86]] : [[0, 0], [r * 0.72, 0], [r * 0.74, 0.006], [r,
      h - lift - 0.004], [r * 0.99, h - lift], [r * 0.91, h -
      lift], [r * 0.9, h - lift - 0.05]];
    k.lathe("main", [0, lift, 0], profile, { sides: 72, sz: d / w, smooth: p.form === "bowl" ? 3 : 0 }); soil(h - (p.form === "bowl" ? (h - lift) * 0.14 : 0.052), r * 0.9, (r * 0.9 * d) / w);
    if (p.legs) for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + Math.PI / 2; const q = p.form === "bowl" ? 0.42 : 0.6; k.tube("legs", [[Math.cos(a) * r * 0.8, 0.004, Math.sin(a) * r * 0.8],
      [Math.cos(a) * r * q, lift + 0.02, Math.sin(a) * r * q]], 0.011, {
      sides: 20 }); }
    return undefined;
  },
};
export function homeware(k, o, p) {
  (KINDS[p.kind] ?? KINDS.etagere)(k, o, p);
}
