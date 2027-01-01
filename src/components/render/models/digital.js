/** Гаджеты: телефоны, планшеты, пульты, клавиатуры, мыши, наушники, геймпады, колонки, кабели, фильтры. */
import { ellipse, roundedRect } from "../geometry.js";
import { run } from "./carcass.js";

const Z = { turn: [90, 0, 0] };
/** Экран с плитками приложений. */
function apps(k, y, w, d, cols, rows) {
  k.box("screen", [0, y, 0], [w, 0.0004, d], 0);
  const c = ["uiamber", "pipeblue", "leaf", "pipered", "plate", "accent"];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) k.box(c[(i * 5 + j * 3) % 6], [-w / 2 + (w * (i + 0.5)) / cols, y + 0.0004, -d / 2 + (d * (j + 0.7)) / (rows + 0.6)], [(w / cols) * 0.62, 0.0003,
    (w / cols) * 0.62], 0);
}
/** Раскладка клавиш: ряды с шириной клавиш в долях. */
const ROWS = [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2], [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25], [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75], [1.25, 1.25,
  1.25, 6.25, 1.25, 1.25, 1.25, 1.25]];
function cable(k, slot, r, from, to, sag = 0) {
  const n = 5;
  k.curve(slot, Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * sag,
    from[2] + (to[2] - from[2]) * t + Math.sin(t * 9) * 0.02]; }), r, { sides: 10 });
}

const KINDS = {
  phone(k, o, p) {
    // На подставке высота предмета — это высота вместе с подставкой, поэтому корпус берёт свои размеры.
    const { w, d, h } = p.dock ? { w: Math.min(o.w, 0.075), d: o.h * 0.8, h: 0.008 } : o;
    const body = () => {
      k.slab("main", [0, 0, 0], roundedRect(w, d, w * 0.15), h, { r: h * 0.36, steps: 4 });
      k.slab("blackglass", [0, h, 0], roundedRect(w * 0.965, d * 0.982, w * 0.135), 0.0003, { r: 0.0001 });
      if (!p.off) k.at([0, h + 0.0004, 0], () => apps(k, 0, w * 0.9, d * 0.95, 4, 7));
      k.cyl("dark", [0, h + 0.0009, -d * 0.45], 0.002, 0.0004, { sides: 14 });
      for (const [i, z] of [-0.42, -0.32, -0.22].entries()) if (i < (p.lens ?? 3)) k.cyl("dark", [-w * 0.3, -0.0018, z * d + 0.004], 0.0068, 0.0025, { sides: 28 });
      k.box("metal", [w / 2, h * 0.3, -d * 0.14], [0.001, h * 0.4, d * 0.1], 0.0003);
    };
    if (p.dock) { k.slab("dark", [0, 0, 0], ellipse(0.045, 0.045, 48), 0.012, { r: 0.003 }); k.pipe("metal", [[0, 0.01, -0.026], [0, 0.075, -0.03], [0, 0.082, -0.012]], 0.006, 0.012); k.cyl("plate", [0, 0.082,
      -0.021], 0.026, 0.0185, { turn: [72, 0, 0], sides: 40 }); return k.at([0, 0.02 + d / 2, -0.006], body, { rx: 72 }); }
    return body();
  },
  tablet(k, { w, d, h }, p) {
    const deep = p.keys ? Math.min(d, w * 0.7) : d;
    const body = () => { k.slab("main", [0, 0, 0], roundedRect(w, deep, 0.012), 0.006, { r: 0.002 }); k.slab("blackglass", [0, 0.006, 0], roundedRect(w * 0.985, deep * 0.98, 0.01), 0.0003, { r: 0.0001 }); k.at([0,
      0.0064, 0], () => apps(k, 0, w * 0.93, deep * 0.91, 6, 3)); };
    if (p.keys) { k.slab("dark", [0, 0, d * 0.2], roundedRect(w, d * 0.94, 0.01), 0.005, { r: 0.0015 }); for (let r = 0; r < 5; r++) for (let i = 0; i < 13; i++) k.box("main", [-w * 0.44 + (i * w * 0.88) / 12,
      0.005, d * (-0.12 + r * 0.095)], [w * 0.058, 0.0014, d * 0.078], 0.0005); k.box("print", [0, 0.005, d * 0.52], [w * 0.36, 0.0006, d * 0.2], 0.0002); return k.at([0,
        0.0055 + (deep / 2) * Math.sin((68 * Math.PI) / 180), -d * 0.36], () => k.at([0, 0, 0],
        body), { rx: 68 }); }
    if (p.stand) {
      // Размер плоского планшета — его толщина, поэтому высоту на подставке задаёт длина экрана.
      const tall = Math.max(h, d * 0.97);
      k.slab("metal", [0, 0, 0], roundedRect(w * 0.5, tall * 0.5, 0.012), 0.005, { r: 0.0015 }); k.box("metal", [0, 0, -0.03], [w * 0.2, tall * 0.6, 0.005], 0.0015); return k.at([0, tall * 0.5, -0.008], body, {
        rx: 72 });
    }
    return body();
  },
  remote(k, { w, d, h }, p) {
    k.slab("main", [0, 0, 0], roundedRect(w, d, p.form === "slim" ? 0.006 : w * 0.45), h, { r: h * 0.32, steps: 5 });
    k.tube("metal", ellipse(w * 0.3, w * 0.3, 40).map(([a, b]) => [a, h + 0.0004, b - d * 0.2]), 0.0008, { closed: true, sides: 6 });
    k.cyl("dark", [0, h - 0.0004, -d * 0.2], w * 0.29, 0.0014, { sides: 40 }); k.cyl("main", [0, h, -d * 0.2], w * 0.13, 0.0018, { sides: 28 });
    k.cyl("pipered", [-w * 0.26, h - 0.0002, -d * 0.42], w * 0.075, 0.0014, { sides: 18 });
    if (p.form !== "slim") for (let r = 0; r < 6; r++) for (let i = 0; i < 3; i++) k.cyl(r === 5 ? ["pipered", "leaf", "pipeblue"][i] : "dark", [(i - 1) * w * 0.27, h - 0.0002, d * (0.02 + r * 0.075)], w * 0.09,
      0.0016, { sides: 16 });
    else for (let i = 0; i < 4; i++) k.cyl("dark", [(i % 2 ? 1 : -1) * w * 0.2, h - 0.0002, d * (0 + Math.floor(i / 2) * 0.11)], w * 0.13, 0.0014, { sides: 20 });
  },
  keyboard(k, { w, d, h }, p) {
    k.slab("main", [0, 0, 0], roundedRect(w, d, 0.008), h * 0.5, { r: 0.002 });
    const full = p.form === "full";
    const main = full ? w * 0.76 : w * 0.97;
    const x0 = -w / 2 + w * 0.015;
    const u = main / 15;
    const top = p.form === "low" ? h * 0.3 : h * 0.55;
    const pitch = (d * 0.94) / 6;
    ROWS.forEach((row, r) => { let x = x0; for (const [i, q] of row.entries()) { const slot = r === 0 && i === 0 ? "accent" : i === 0 || i === row.length - 1 || (r === 4 &&
      i !== 3) ? "accent2" : "plate"; k.box(slot, [x + (q * u) / 2, h * 0.5, -d * 0.47 + pitch * (r + 1.5)], [q * u - 0.0016, top, pitch - 0.0018], 0.0018); x += q * u; } });
    for (let i = 0; i < 13; i++) k.box(i ? "accent2" : "accent", [x0 + main * ((i + 0.5) / 13), h * 0.5, -d * 0.47 + pitch * 0.5], [main / 13 - 0.0016, top * 0.8, pitch - 0.004], 0.0016);
    if (full) for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) k.box(i === 3 ? "accent2" : "plate", [w / 2 - w * 0.2 + (i + 0.5) * w * 0.047, h * 0.5, -d * 0.47 + pitch * (r + 1.5)], [w * 0.043, top,
      pitch - 0.0018], 0.0016);
    if (p.glow) k.box("glowblue", [0, h * 0.5, 0], [w * 0.97, 0.0008, d * 0.92], 0);
  },
  mouse(k, { w, d, h }, p) {
    k.sheet("main", [0, 0, 0], (u, v) => { const [a, q] = [v * Math.PI * 2, Math.sin((u * Math.PI) / 2)]; const z = Math.sin(a) * d * 0.5 * q; return [Math.cos(a) * w * 0.5 * q * (1 - 0.07 * Math.cos(2 * a)),
      h * Math.cos((u * Math.PI) / 2) ** 0.72 * (1 + 0.12 * (z / d)), z]; }, 26, 56, [d, w]);
    k.curve("dark", [0.12, 0.3, 0.48, 0.66, 0.82].map((a) => [0, h * Math.cos(a * 1.571) ** 0.72 * (1 - 0.06 * Math.sin(a * 1.571)) + 0.0001, -Math.sin(a * 1.571) * d * 0.5]), 0.0006, { sides: 6 });
    k.cyl("rubber", [-0.0035, h * 0.88 - 0.0055, -d * 0.24], 0.0088, 0.007, { turn: [0, 0, -90], sides: 28 });
    if (p.pad) k.slab("dark", [0, -0.0004, 0], roundedRect(w * 3.6, d * 1.9, 0.01), 0.003, { r: 0.001 });
    if (p.form === "wired") cable(k, "cord", 0.0018, [0, 0.006, -d * 0.5], [0.05, 0.003, -d * 3], 0);
  },
  headphones(k, { w, d, h }, p) {
    const r = w * 0.42;
    k.curve("main", Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (i / 16); return [Math.cos(a) * r, h * 0.42 + Math.sin(a) * h * 0.55, 0]; }), 0.0065, { sides: 16, flat: 2 });
    k.curve("leather", Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.22 + (i / 8) * 0.56); return [Math.cos(a) * r * 0.94, h * 0.42 + Math.sin(a) * h * 0.51, 0]; }), 0.011, { sides: 16, flat: 1.4 });
    for (const s of [-1, 1]) { k.at([s * r, h * 0.3, 0], () => { k.lathe("main", [0, 0, 0], [[0, 0], [h * 0.2, 0], [h * 0.23, 0.008], [h * 0.2, 0.024], [0, 0.03]], { turn: [0, 0, s * -90],
      sides: 48 }); k.tube("leather", ellipse(h * 0.17, h * 0.2, 48).map(([a, b]) => [-s * 0.012, b, a]), 0.0135, { closed: true, sides: 18 }); k.tube("metal", ellipse(h * 0.11, h * 0.11, 40).map(([a,
        b]) => [s * 0.0285, b, a]), 0.0012, { closed: true, sides: 6 }); }); k.box("metal", [s * r, h * 0.36, 0], [0.004, h * 0.18, 0.018], 0.0012); }
    if (p.stand) { k.slab("legs", [0, -h * 0.34, 0], roundedRect(w * 0.6, d * 1.4, 0.02), 0.012, { r: 0.003 }); k.box("legs", [0, -h * 0.34, 0], [0.03, h * 1.24, 0.016], 0.004); k.cyl("legs", [0, h * 0.9,
      -0.03], 0.024, 0.06, { ...Z, sides: 32 }); }
  },
  gamepad(k, { w, d, h }, p) {
    k.slab("main", [0, h * 0.3, -d * 0.1], roundedRect(w * 0.72, d * 0.6, 0.03), h * 0.5, { r: h * 0.2, steps: 6 });
    for (const s of [-1, 1]) k.curve("main", [[s * w * 0.3, h * 0.56, -d * 0.18], [s * w * 0.37, h * 0.5, d * 0.1], [s * w * 0.4, h * 0.3, d * 0.42]], (t) => h * (0.4 - 0.1 * t), { sides: 28 });
    for (const s of [-1, 1]) k.ball("main", [s * w * 0.4, h * 0.3, d * 0.42], h * 0.3, { sides: 28, rows: 18 });
    for (const [x, z] of [[-0.15, 0.06], [0.15, 0.06]]) { k.cyl("dark", [x * w, h * 0.76, z * d], 0.0155, 0.004, { sides: 32 }); k.cyl("dark", [x * w, h * 0.78, z * d], 0.005, h * 0.2, {
      sides: 16 }); k.lathe("rubber", [x * w, h * 0.96, z * d], [[0, 0], [0.0095, 0], [0.0105, 0.004], [0.008, 0.005], [0, 0.0035]], { sides: 28 }); }
    for (const [i, [x, z]] of [[0, -1], [1, 0], [0, 1], [-1, 0]].entries()) { k.cyl(["leaf", "pipered", "pipeblue", "uiamber"][i], [w * 0.29 + x * 0.0115, h * 0.79, -d * 0.18 + z * 0.0115], 0.0046, 0.004, {
      sides: 18 }); }
    k.box("dark", [-w * 0.29, h * 0.79, -d * 0.18], [0.024, 0.004, 0.0085], 0.0015); k.box("dark", [-w * 0.29, h * 0.79, -d * 0.18], [0.0085, 0.0041, 0.024], 0.0015);
    if (p.pad !== false) k.slab("accent", [0, h * 0.795, -d * 0.2], roundedRect(w * 0.26, d * 0.26, 0.006), 0.002, { r: 0.0006 });
    for (const s of [-1, 1]) { k.box("dark", [s * w * 0.27, h * 0.5, -d * 0.42], [w * 0.15, h * 0.18, 0.016], 0.004); k.box("dark", [s * w * 0.27, h * 0.24, -d * 0.4], [w * 0.13, h * 0.22, 0.024], 0.006); }
    k.box("glowblue", [0, h * 0.803, -d * 0.35], [w * 0.2, 0.001, 0.002], 0);
  },
  /** Колонка: портативная, полочная, умная с экраном. */
  speaker(k, { w, d, h }, p) {
    if (p.form === "tube") { k.lathe("main", [-w / 2, h / 2, 0], [[h * 0.38, 0], [h * 0.48, 0.006], [h * 0.5, 0.02], [h * 0.5, w - 0.02], [h * 0.48, w - 0.006], [h * 0.38, w], [0, w - 0.004]], { turn: [0, 0,
      -90], sides: 56 }); for (const s of [-1, 1]) k.cyl("dark", [s * w * 0.5 - (s > 0 ? 0.004 : 0), h / 2, 0], h * 0.36, 0.004, { turn: [0, 0, -90], sides: 48 }); return k.pipe("cord", [[w * 0.4, h * 0.94, 0],
        [w * 0.44, h * 1.2, 0], [w * 0.3, h * 1.2, 0], [w * 0.28, h * 0.95, 0]], 0.003, 0.01); }
    if (p.form === "shelf") { const n = p.n ?? 2; for (let i = 0; i < n; i++) k.at([n === 1 ? 0 : -w / 2 + (w * (i + 0.5)) / n, 0, 0], () => { const q = Math.min(w / n - 0.01, 0.24); k.box("main", [0, 0, 0], [q,
      h, d], 0.004); k.box("dark", [0, 0.004, d / 2], [q - 0.008, h - 0.008, 0.004], 0.001); for (const [y, r] of [[0.34, 0.4], [0.76, 0.17]]) { k.lathe("metal", [0, h * y, d / 2 + 0.003], [[q * r * 0.94, 0],
        [q * r * 1.06, 0], [q * r * 1.06, 0.004], [q * r * 0.94, 0.005]], { ...Z, sides: 56 }); k.moves(run({ kind: "slide", shift: [0, 0, 0.0018], loop: 46 }), [0, h * y, d / 2 + 0.003], () => k.lathe("rubber",
          [0, 0, 0], [[0, 0.003], [q * r * 0.28, 0.0015], [q * r * 0.3, -0.001], [q * r * 0.78, 0.002], [q * r * 0.86, 0.006], [q * r * 0.94, 0.002]], { ...Z, sides: 56 })); } }); return k; }
    if (p.form === "show") { k.at([0, h * 0.54, 0], () => { k.box("main", [0, -h * 0.44, 0], [w, h * 0.9, 0.012], 0.006); k.box("blackglass", [0, -h * 0.43, 0.0062], [w * 0.97, h * 0.87, 0.0006],
      0); k.box("screen", [0, -h * 0.38, 0.0066], [w * 0.88, h * 0.76, 0.0005], 0); }, { rx: -14 }); k.cyl("dark", [0, h * 0.2, -d * 0.2], 0.016, h * 0.3, { sides: 24 }); return k.sheet("accent", [0, 0,
        -d * 0.03], (u, v) => {
        const a = Math.PI * v; return [Math.cos(a) * w * 0.4 * (1 - u * 0.3), u * h * 0.6, -Math.sin(a) * d * 0.36 * (1 - u * 0.3)]; }, 12, 24, [h, w]); }
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.4, 0], [w * 0.47, h * 0.08], [w * 0.5, h * 0.4], [w * 0.47, h * 0.86], [w * 0.4, h * 0.97], [0, h * 0.98]], { sides: 64, sz: d / w, smooth: 2 });
    k.cyl("dark", [0, h * 0.975, 0], w * 0.3, 0.002, { sides: 48 });
    return k.tube("glowblue", ellipse(w * 0.32, (w * 0.32 * d) / w, 48).map(([a, b]) => [a, h * 0.98, b]), 0.0016, { closed: true, sides: 6 });
  },
  /** Сетевой фильтр: ряд розеток под 45°, кнопка, вилка на проводе. */
  strip(k, { w, d, h }, p) {
    const n = p.n ?? 5;
    k.slab("main", [0, 0, 0], roundedRect(w, d, 0.012), h, { r: 0.004, steps: 4 });
    const body = w - 0.07;
    for (let i = 0; i < n; i++) k.at([-w / 2 + 0.02 + (body * (i + 0.5)) / n, h, 0], () => { k.lathe("plate", [0, 0, 0], [[0.0205, 0], [0.0215, 0.0012], [0.0195, 0.0014], [0.0188, -0.006], [0, -0.006]], {
      sides: 40 }); for (const s of [-1, 1]) { k.cyl("dark", [s * 0.0095 * 0.707, -0.0059, s * 0.0095 * 0.707], 0.0024, 0.0005, { sides: 14 }); k.box("steel", [s * 0.0165 * 0.707, -0.006, -s * 0.0165 * 0.707],
        [0.003, 0.005, 0.003], 0.0005); } });
    if (p.usb) for (let i = 0; i < 3; i++) k.box("dark", [w / 2 - 0.036, h, -0.014 + i * 0.012], [0.013, 0.0004, 0.005], 0);
    k.box("pipered", [w / 2 - 0.016, h - 0.001, 0], [0.014, 0.005, 0.022], 0.002);
    k.curve("cord", [[w / 2, h * 0.4, 0], [w / 2 + 0.12, 0.004, 0.03], [w / 2 + 0.2, 0.004, 0.16], [w / 2 + 0.06, 0.004, 0.24], [-w * 0.2, 0.004, 0.2]], 0.0038, { sides: 10 });
    k.at([-w * 0.2 - 0.02, 0.018, 0.2], () => { k.lathe("main", [0, 0, 0], [[0, 0], [0.0175, 0], [0.0175, 0.018], [0.008, 0.034], [0.005, 0.044], [0, 0.044]], { turn: [0, 0, -90],
      sides: 32 }); for (const s of [-1, 1]) k.cyl("steel", [-0.019, 0, s * 0.0095], 0.0024, 0.02, { turn: [0, 0, -90], sides: 12 }); });
    if (p.wall) k.at([0, 0, 0], () => k.box("dark", [0, -0.003, 0], [w * 0.7, 0.003, d * 0.5], 0.001));
  },
  /** Удлинитель на катушке, бухта кабеля, пучок проводов, гофра с кабелями. */
  wires(k, { w, d, h }, p) {
    if (p.form === "reel") { k.pipe("main", [[-w * 0.4, 0, d * 0.4], [-w * 0.4, h * 0.5, 0], [-w * 0.4, h * 0.94, 0], [w * 0.4, h * 0.94, 0], [w * 0.4, h * 0.5, 0], [w * 0.4, 0, d * 0.4]], 0.011,
      0.04); k.tube("main", [[-w * 0.4, 0.011, d * 0.4], [w * 0.4, 0.011, d * 0.4]], 0.011); k.tube("main", [[-w * 0.4, h * 0.46, 0], [-w * 0.4, 0.011, -d * 0.4], [w * 0.4, 0.011, -d * 0.4], [w * 0.4, h * 0.46,
        0]], 0.011); for (const s of [-1, 1]) k.cyl("accent", [s * w * 0.27 - 0.003, h * 0.48, 0], h * 0.38, 0.006, { turn: [0, 0, -90], sides: 56 }); for (let i = 0; i < 9; i++) k.tube("cord", ellipse(h * 0.3,
          h * 0.3, 48).map(([a, b]) => [-w * 0.22 + (i * w * 0.44) / 8, h * 0.48 + b, a]), 0.0095, { closed: true, sides: 10 }); k.tube("steel", [[-w * 0.4, h * 0.48, 0], [w * 0.4, h * 0.48, 0]], 0.0085, {
            sides: 24 }); k.cyl("dark", [-w * 0.27, h * 0.48, 0], h * 0.27, w * 0.54, { turn: [0, 0, -90], sides: 48 }); return k.box("dark", [w * 0.29, h * 0.36, 0], [0.02, h * 0.24, h * 0.24], 0.004); }
    if (p.form === "bundle") { const n = p.n ?? 5; for (let i = 0; i < n; i++) k.curve(["cord", "plate", "pipeblue", "pipered", "uiamber", "leaf"][i % 6], Array.from({ length: 7 }, (_,
      j) => [-w / 2 + (w * j) / 6, 0.006 + h * 0.3 * Math.abs(Math.sin(j * 1.3 + i)) * 0.5, Math.sin(j * 0.9 + i * 1.1) * d * 0.34 + (i - n / 2) * 0.004]), 0.0034, { sides: 10 }); return k; }
    for (let i = 0; i < 14; i++) k.tube("main", ellipse(w * (0.34 + 0.02 * (i % 4)), d * (0.34 + 0.02 * (i % 4)), 60).map(([a, b]) => [a + 0.004 * Math.sin(i * 2.1), 0.007 + Math.floor(i / 4) * 0.011,
      b + 0.004 * Math.cos(i * 1.7)]), 0.0055, { closed: true, sides: 10 });
    return k.at([0, 0, 0], () => { for (let i = 0; i < 3; i++) k.at([0, 0, 0], () => k.box("dark", [w * 0.37, 0, 0], [w * 0.13, 0.052, 0.008], 0.002), { ry: i * 120 }); });
  },
  /** Фен, стайлер, бритва, зубная щётка на базе. */
  beauty(k, { w, d, h }, p) {
    if (p.form === "brush") { k.slab("main", [0, 0, 0], ellipse(0.026, 0.034), 0.018, { r: 0.004 }); k.lathe("main", [0, 0.018, 0], [[0, 0], [0.0125, 0], [0.0145, h * 0.2], [0.0125, h * 0.56], [0.005, h * 0.6],
      [0.0035, h * 0.86], [0, h * 0.86]], { sides: 32 }); k.box("accent", [0, h * 0.86, 0.002], [0.012, h * 0.12, 0.007], 0.003); for (let i = 0; i < 20; i++) k.cyl(i % 3 ? "plate" : "pipeblue",
        [((i % 4) - 1.5) * 0.0026, h * 0.885 + Math.floor(i / 4) * 0.0034, 0.005], 0.0009, 0.0095, { ...Z, sides: 6 }); return k.cyl("glowblue", [0, h * 0.34, 0.014], 0.003, 0.0006, { ...Z, sides: 14 }); }
    if (p.form === "styler") { for (const s of [-1, 1]) k.at([-w * 0.46, h * 0.5, 0], () => { k.box("main", [w * 0.46, s * 0.004 - 0.009, 0], [w * 0.92, 0.018, 0.028], 0.007); k.box("metal", [w * 0.72,
      s * 0.002 - (s > 0 ? 0.004 : -0.002), 0], [w * 0.36, 0.002, 0.024], 0.0005); }, { rz: s * 5 }); return cable(k, "cord", 0.0034, [-w * 0.46, h * 0.5, 0], [-w * 0.9, 0.004, d], 0); }
    // Фен на боку либо на подставке: сопло смотрит в +x.
    k.lathe("main", [-w * 0.46, h * 0.76, 0], [[0, 0.004], [h * 0.12, 0], [h * 0.17, w * 0.06], [h * 0.18, w * 0.34], [h * 0.13, w * 0.62]], { turn: [0, 0, -90], sides: 48, smooth: 2 });
    k.lathe("dark", [w * 0.16, h * 0.76, 0], [[h * 0.125, 0], [h * 0.12, w * 0.12], [h * 0.14, w * 0.3], [h * 0.12, w * 0.3], [0, w * 0.2]], { turn: [0, 0, -90], sides: 40, sz: 0.6 });
    for (let i = 1; i < 6; i++) k.tube("metal", ellipse((h * 0.13 * i) / 6, (h * 0.13 * i) / 6, 32).map(([a, b]) => [-w * 0.461, h * 0.76 + b, a]), 0.0009, { closed: true, sides: 6 });
    k.at([-w * 0.16, h * 0.02, 0], () => { k.box("main", [0, 0, 0], [0.036, h * 0.64, 0.028], 0.012, { steps: 5 }); for (const y of [0.4, 0.5]) k.box("accent", [0.0185, h * y, 0], [0.004, 0.014, 0.012],
      0.0015); }, { rz: 6 });
    return cable(k, "cord", 0.0036, [-w * 0.16, h * 0.03, 0], [w * 0.7, 0.004, d * 1.2], 0);
  },
  /** Роутер, модем, приставка, проектор, принтер. */
  box(k, { w, d, h }, p) {
    if (p.form === "projector") { k.slab("main", [0, 0.01, 0], roundedRect(w, d, 0.03), h - 0.01, { r: 0.012, steps: 5 }); k.lathe("dark", [w * 0.24, h * 0.54, d / 2 - 0.006], [[0, 0.004], [0.026, 0.006], [0.03,
      0.02], [0.036, 0.02], [0.036, 0]], { ...Z, sides: 48 }); k.lathe("blackglass", [w * 0.24, h * 0.54, d / 2 + 0.002], [[0, 0.009], [0.018, 0.006], [0.028, 0]], { ...Z,
        sides: 40 }); for (let i = 0; i < 16; i++) k.box("dark", [-w * 0.4 + i * 0.011, h * 0.3, d / 2 - 0.0006], [0.005, h * 0.44, 0.0014], 0.0004); return k.at([0, 0, 0], () => k.legs(w, d,
          () => k.cyl("rubber", [0, 0, 0], 0.01, 0.012, { sides: 20 }), 0.04)); }
    if (p.form === "printer") { k.box("main", [0, 0, 0], [w, h * 0.72, d], 0.014, { steps: 4 }); k.moves({ kind: "turn", axis: "x", angle: -64 }, [0, h * 0.72, -d / 2], () => { k.box("accent", [0, 0, d * 0.5],
      [w * 0.98, h * 0.2, d * 0.998], 0.01); }); for (const s of [-1, 1]) k.box("dark", [s * w * 0.3, h * 0.72 - 0.012, -d / 2 + 0.002], [0.05, 0.022, 0.012], 0.002);
      k.inside(() => k.box("blackglass", [0, h * 0.72, 0], [w * 0.8, 0.001, d * 0.7], 0)); k.box("dark", [0, h * 0.2, d / 2], [w * 0.74, h * 0.2, 0.002],
        0.001); k.moves({ kind: "slide", shift: [0, 0, 0.12] }, [0, h * 0.18, d * 0.3], () => { k.box("dark", [0, 0, 0], [w * 0.7, 0.006, d * 0.38], 0.002); k.box("paper", [0, 0.006, 0.01], [0.21, 0.004,
          d * 0.34], 0.0004); }); return k.at([w * 0.3, h * 0.52, d / 2], () => { k.box("blackglass", [0, 0, 0.004], [w * 0.26, h * 0.16, 0.008], 0.002); k.box("screen", [-w * 0.03, h * 0.03, 0.0083], [w * 0.14,
            h * 0.1, 0.0006], 0); }, { rx: -16 }); }
    if (p.form === "mesh") { const n = p.n ?? 3; for (let i = 0; i < n; i++) k.at([-w / 2 + (w * (i + 0.5)) / n, 0, 0], () => { const r = Math.min(w / n, d) * 0.46; k.lathe("main", [0, 0, 0], [[0, 0], [r * 0.9,
      0], [r, 0.01], [r, h * 0.92], [r * 0.9, h], [0, h]], { sides: 56 }); k.tube("glowblue", ellipse(r * 0.6, r * 0.6, 40).map(([a, b]) => [a, h, b]), 0.0014, { closed: true, sides: 6 }); }); return k; }
    // Роутер с антеннами и мигающими огоньками.
    const body = Math.min(h, 0.035); k.slab("main", [0, 0.004, 0], roundedRect(w, d, 0.02), body, { r: 0.008, steps: 4 });
    for (let i = 0; i < 6; i++) k.cyl("glow", [-w * 0.2 + i * w * 0.08, body * 0.6, d / 2 - 0.0002], 0.0014, 0.001, { ...Z, sides: 10 });
    const n = p.n ?? 4; for (let i = 0; i < n; i++) k.at([-w * 0.42 + (w * 0.84 * i) / Math.max(1, n - 1), body * 0.6, -d / 2], () => { k.cyl("dark", [0, -0.004, -0.004], 0.006, 0.012, {
      sides: 18 }); k.box("main", [0, 0.006, -0.004], [0.011, h - body, 0.0075], 0.003); }, { rz: (i - (n - 1) / 2) * -7 });
    return cable(k, "cord", 0.0025, [w * 0.2, 0.012, -d / 2], [w * 0.9, 0.003, -d * 0.6], 0);
  },
};
export function digital(k, o, p) {
  (KINDS[p.kind] ?? KINDS.phone)(k, o, p);
}
