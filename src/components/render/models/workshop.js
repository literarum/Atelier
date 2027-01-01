/** Мастерская: верстак, стена инструментов, электроинструмент, стремянки, баллоны, малярное. */
import { ellipse, roundedRect } from "../geometry.js";
import { run } from "./carcass.js";

const X = { turn: [0, 0, -90] };
const Z = { turn: [90, 0, 0] };
/** Ручной инструмент лежит в плоскости xy, лицом к +z; l — длина. */
const HAND = {
  hammer(k, l) { k.tube("legs", [[0, 0, 0], [0, l * 0.92, 0]], (t) => 0.0125 - 0.003 * Math.sin(t * Math.PI), { sides: 20 }); k.cyl("steel", [0.012, l * 0.9, 0], 0.0145, 0.045, { ...X, sides: 28,
    bevel: 0.002 }); k.box("steel", [0, l * 0.9 - 0.013, 0], [0.034, 0.026, 0.024], 0.004); k.pipe("steel", [[-0.012, l * 0.9, 0], [-0.05, l * 0.9, 0], [-0.075, l * 0.86, 0]], 0.0075, 0.02, { flat: 1.3 }); },
  driver(k, l) { k.lathe("accent", [0, 0, 0], [[0, 0], [0.013, 0.004], [0.0165, 0.02], [0.0145, l * 0.3], [0.009, l * 0.38], [0.011, l * 0.42], [0.005, l * 0.43]], { sides: 8, smooth: 2 }); k.cyl("steel", [0,
    l * 0.42, 0], 0.0033, l * 0.55, { sides: 14 }); k.box("steel", [0, l * 0.96, 0], [0.0075, l * 0.04, 0.0014], 0.0003); },
  pliers(k, l) { for (const s of [-1, 1]) { k.curve("accent", [[s * 0.004, l * 0.6, 0], [s * 0.022, l * 0.44, 0], [s * 0.03, l * 0.2, 0], [s * 0.02, 0, 0]], 0.0072, { sides: 14 }); k.lathe("steel", [s * 0.006,
    l * 0.62, 0], [[0.0085, 0], [0.0105, 0.012], [0.004, l * 0.36]], { sides: 12, sz: 0.7 }); } k.cyl("steel", [0, l * 0.6, -0.009], 0.0125, 0.018, { ...Z, sides: 28 }); },
  wrench(k, l) { k.box("steel", [0, l * 0.12, 0], [0.017, l * 0.76, 0.006], 0.0025); for (const y of [0.06, 0.94]) k.tube("steel", Array.from({ length: 22 }, (_, i) => {
    const a = (y > 0.5 ? 1 : -1) * (Math.PI / 2 + 0.55 + (i / 21) * (Math.PI * 2 - 1.1)); return [Math.cos(a) * 0.0145, l * y + Math.sin(a) * 0.0145, 0]; }), 0.0052, { sides: 10 }); },
  saw(k, l) { k.sheet("steel", [0, l * 0.24, 0], (u, v) => [(v - 0.5) * (0.12 - 0.075 * u) + (v > 0.95 ? 0.004 * Math.sin(u * 260) : 0), u * l * 0.76, 0], 180, 12, [l, 0.1]); k.sheet("steel", [0, l * 0.24,
    -0.0012], (u, v) => [(0.5 - v) * (0.12 - 0.075 * u), u * l * 0.76, 0], 4, 2, [l, 0.1]); k.tube("legs", roundedRect(0.105, l * 0.24, 0.035).map(([a, b]) => [a, l * 0.15 + b, 0]), 0.0115, { closed: true,
      sides: 14 }); },
  level(k, l) { k.box("accent", [0, 0, 0], [0.024, l, 0.05], 0.003); for (const y of [0.16, 0.5, 0.84]) { k.box("dark", [0, l * y - 0.026, 0.0155], [0.0246, 0.052, 0.02], 0.002); k.tube("glowblue", [[0,
    l * y - 0.018, 0.0262], [0, l * y + 0.018, 0.0262]], 0.0055, { sides: 14 }); } },
  tape(k) { k.slab("accent", [0, 0.034, -0.016], roundedRect(0.072, 0.066, 0.022), 0.032, { ...Z, r: 0.005 }); k.box("uiamber", [-0.008, 0.066, 0], [0.0008, 0.05, 0.018], 0); k.box("steel", [-0.01, 0.1148, 0],
    [0.006, 0.0014, 0.018], 0.0002); k.cyl("plate", [0, 0.034, 0.0155], 0.021, 0.0012, { ...Z, sides: 32 }); },
  knife(k, l) { k.box("accent", [0, 0, 0], [0.026, l * 0.72, 0.014], 0.006); k.box("dark", [0, l * 0.3, 0.007], [0.01, 0.04, 0.004], 0.002); k.box("steel", [0.002, l * 0.7, 0], [0.018, l * 0.26, 0.0007], 0.0001); },
};
const LIST = Object.keys(HAND);
const LONG = { hammer: 0.32, driver: 0.22, pliers: 0.2, wrench: 0.22, saw: 0.5, level: 0.4, tape: 0.07, knife: 0.17 };

/** Электроинструмент. Рабочая часть смотрит в +x. */
const POWER = {
  drill(k, w, h) { k.lathe("main", [-w * 0.46, h * 0.78, 0], [[0, 0], [h * 0.13, 0.004], [h * 0.15, w * 0.1], [h * 0.15, w * 0.52], [h * 0.11, w * 0.6]], { ...X, sides: 36 }); k.moves(run({ kind: "spin",
    axis: "x", speed: 20 }), [0, h * 0.78, 0], () => { k.lathe("dark", [w * 0.13,
    0, 0], [[h * 0.115, 0], [h * 0.12, w * 0.05], [h * 0.1, w * 0.15], [h * 0.05, w * 0.2], [0.0024, w * 0.2]], { ...X, sides: 28 }); k.tube("steel", Array.from({ length: 40 }, (_,
      i) => [w * (0.32 + (0.17 * i) / 39), 0.0012 * Math.sin(i * 0.9), 0.0012 * Math.cos(i * 0.9)]), 0.0028, { sides: 8 }); }); k.at([-w * 0.1, h * 0.24, 0], () => k.box("dark", [0, 0, 0], [w * 0.2,
        h * 0.5, w * 0.17], 0.018, { steps: 5 }), { rz: 8 }); k.box("main", [-w * 0.12, 0, 0], [w * 0.42, h * 0.24, w * 0.32], 0.012); k.box("accent", [w * 0.02, h * 0.55, 0], [0.012, h * 0.1, 0.016],
          0.004); k.at([0, 0, 0], () => { for (let i = 0; i < 6; i++) k.box("dark", [-w * 0.4 + i * 0.008, h * 0.78, h * 0.1405], [0.0035, h * 0.1, 0.012], 0.001); }); },
  grinder(k, w, h) { k.lathe("main", [-w * 0.5, h * 0.42, 0], [[0, 0], [h * 0.24, 0.004], [h * 0.27, w * 0.1], [h * 0.24, w * 0.42], [h * 0.3, w * 0.5], [h * 0.3, w * 0.66]], { ...X, sides: 36 }); k.box("steel",
    [w * 0.27, h * 0.16, 0], [w * 0.22, h * 0.56, h * 0.6], 0.012); k.moves(run({ kind: "spin", axis: "y", speed: 26 }), [w * 0.29, h * 0.08, 0], () => { k.cyl("dark", [0, 0, 0], h * 0.62, 0.0026, {
      sides: 64 }); k.cyl("steel", [0, -0.006, 0], h * 0.16, 0.012, { sides: 6 }); }); k.sheet("steel", [w * 0.29, h * 0.19, 0], (u, v) => {
        const a = Math.PI * (0.5 + v); return [Math.cos(a) * h * 0.68 * Math.min(1, u * 1.6), -Math.max(0, u - 0.62) * h * 0.4, Math.sin(a) * h * 0.68 * Math.min(1, u * 1.6)]; }, 8, 30, [0.1,
          0.2]); k.lathe("accent", [w * 0.27, h * 0.44, h * 0.3], [[0.008, 0], [0.013, 0.012], [0.0155, 0.07], [0.0145, 0.1], [0, 0.104]], { ...Z, sides: 28 }); },
  jigsaw(k, w, h) { k.box("steel", [0.02, 0.02, 0], [w * 0.8, 0.005, w * 0.32], 0.002); k.box("main", [0, h * 0.24, 0], [w * 0.8, h * 0.34, w * 0.26], 0.026, { steps: 6 }); k.pipe("dark", [[-w * 0.32, h * 0.5,
    0], [-w * 0.3, h * 0.92, 0], [w * 0.22, h * 0.92, 0], [w * 0.3, h * 0.5, 0]], w * 0.075, 0.05, { sides: 24 }); k.box("accent", [-w * 0.02, h * 0.76, 0], [0.05, 0.02, 0.016], 0.004); k.box("steel", [w * 0.32,
      h * 0.1, 0], [0.022, h * 0.16, 0.022], 0.003); k.moves(run({ kind: "slide", shift: [0, 0.016, 0], loop: 40 }), [w * 0.32, 0, 0], () => k.box("steel", [0, 0.021, 0], [0.008, 0.079, 0.0014], 0.0002)); },
  rotary(k, w, h) { k.lathe("main", [-w * 0.5, h * 0.62, 0], [[0, 0], [h * 0.2, 0.004], [h * 0.23, w * 0.08], [h * 0.23, w * 0.5], [h * 0.16, w * 0.6]], { ...X, sides: 36 }); k.lathe("dark", [w * 0.1, h * 0.62,
    0], [[h * 0.15, 0], [h * 0.12, w * 0.08], [h * 0.07, w * 0.12], [0, w * 0.12]], { ...X, sides: 30 }); k.moves(run({ kind: "spin", axis: "x", speed: 16 }), [0, h * 0.62, 0], () => k.tube("steel", Array.from({
      length: 60 }, (_, i) => [w * (0.2 + (0.3 * i) / 59), 0.0016 * Math.sin(i * 0.8), 0.0016 * Math.cos(i * 0.8)]), 0.0042, { sides: 10 })); k.pipe("dark", [[-w * 0.44,
      h * 0.6, 0], [-w * 0.52, h * 0.52, 0], [-w * 0.5, h * 0.06, 0], [-w * 0.3, h * 0.04, 0], [-w * 0.26, h * 0.46, 0]], h * 0.075, 0.05, { sides: 22 }); k.lathe("accent", [w * 0.06, h * 0.5, 0], [[0.012, 0],
        [0.0155, -0.02], [0.0165, -h * 0.34], [0, -h * 0.4]], { sides: 26 }); },
  sander(k, w, h) { k.moves(run({ kind: "slide", shift: [0.0014, 0, 0], loop: 30 }), [0, 0, 0], () => { k.cyl("dark", [w * 0.1, 0, 0], w * 0.3, 0.014, { sides: 60 }); k.cyl("plate", [w * 0.1, 0.014, 0],
    w * 0.28, 0.013, { sides: 56 }); }); k.lathe("main", [w * 0.1, 0.026, 0], [[w * 0.27, 0],
    [w * 0.26, h * 0.3], [w * 0.2, h * 0.52], [w * 0.24, h * 0.8], [w * 0.18, h * 0.95], [0, h]], { sides: 48, smooth: 3 }); k.cushion("cord", [-w * 0.34, h * 0.08, 0], [w * 0.3, h * 0.5, w * 0.24], { r: 0.03,
      puff: [0.01, 0.01, 0.01] }); k.box("accent", [w * 0.1, h * 0.62, w * 0.21], [0.03, 0.014, 0.01], 0.003); },
};

const KINDS = {
  hand(k, { w, h }, p) { const what = HAND[p.form] ? p.form : "hammer"; k.at([-w / 2, h / 2, 0], () => HAND[what](k, Math.max(w, 0.06)), { rz: -90 }); },
  power(k, { w, h }, p) { (POWER[p.form] ?? POWER.drill)(k, w, h); },
  /** Перфорированная панель с инструментами. */
  board(k, { w, d, h }, p) {
    const back = -d / 2;
    k.box("main", [0, 0, back + 0.004], [w, h, 0.008], 0.002);
    for (let x = 0.03; x < w - 0.02; x += 0.05) for (let y = 0.03; y < h - 0.02; y += 0.05) k.box("dark", [-w / 2 + x, y - 0.006, back + 0.0082], [0.005, 0.012, 0.0006], 0);
    if (p.shelf) { k.box("legs", [0, h - 0.018, 0.02], [w, 0.018, d + 0.04], 0.002, { grain: "x" }); for (const s of [-1, 1]) k.box("steel", [s * w * 0.4, h - 0.1, back + 0.05], [0.018, 0.082, 0.08], 0.002); }
    if (p.empty) return;
    const rows = p.rows ?? Math.max(1, Math.floor(h / 0.42));
    for (let r = 0; r < rows; r++) { let x = -w / 2 + 0.07; let i = r * 3; while (x < w / 2 - 0.06) { const what = LIST[i % LIST.length]; const l = Math.min(LONG[what], (h / rows) * 0.86); k.at([x,
      (h * r) / rows + ((h / rows) - l) / 2, back + 0.034], () => HAND[what](k, l)); for (const s of [-1, 1]) k.tube("steel", [[x + s * 0.004, (h * r) / rows + (h / rows) / 2, back + 0.006], [x + s * 0.004,
        (h * r) / rows + (h / rows) / 2, back + 0.03]], 0.0018, { sides: 7 }); k.tube("steel", [[x - 0.016, (h * r) / rows + (h / rows + l) / 2 - 0.05, back + 0.008], [x - 0.016,
        (h * r) / rows + (h / rows + l) / 2 - 0.05, back + 0.05]], 0.0018, { sides: 7 }); x += what === "saw" ? 0.17 : what === "hammer" || what === "tape" ? 0.12 : 0.085; i++; } }
    const bins = p.bins ?? 3;
    for (let i = 0; i < bins; i++) {
      const [x, wide] = [bins === 3 ? -w * 0.3 + i * w * 0.3 : ((i + 0.5) / bins - 0.5) * w * 0.9, Math.min(0.11, (w * 0.86) / Math.max(1, bins))];
      k.box("accent", [x, 0.01, back + 0.05], [wide, 0.05, 0.08], 0.004);
      k.box("dark", [x, 0.052, back + 0.05], [wide - 0.012, 0.009, 0.068], 0.001);
    }
  },
  /** Верстак с тисками и ящиками. */
  bench(k, { w, d, h }, p) {
    const top = 0.055;
    k.box("legs", [0, h - top, 0], [w, top, d], 0.004);
    for (const s of [-1, 1]) for (const z of [-1, 1]) k.box("main", [s * (w / 2 - 0.05), 0, z * (d / 2 - 0.05)], [0.06, h - top, 0.06], 0.003);
    k.box("legs", [0, 0.16, 0], [w - 0.12, 0.025, d - 0.06], 0.002);
    const n = p.drawers ?? 3;
    const pitch = Math.min(0.15, (h - top - 0.06) / n);
    for (let i = 0; i < n; i++) k.moves({ kind: "slide", shift: [0, 0, d * 0.56], group: `d${i}` }, [w * 0.24, h - top - pitch * (i + 1), 0], () => { k.box("main", [0, 0, d / 2 - 0.03], [w * 0.38, pitch - 0.008, 0.018],
      0.003); k.box("steel", [0, Math.min(0.1, pitch - 0.035), d / 2 - 0.012], [w * 0.2, 0.012, 0.02], 0.003); k.box("dark", [0, 0.012, 0], [w * 0.36, 0.01, d * 0.9], 0.001); for (const s of [-1,
        1]) k.box("dark", [s * w * 0.178,
        0.012, 0], [0.004, Math.min(0.1, pitch - 0.024), d * 0.9], 0.0005); k.inside(() => { k.box("dark", [0, 0.02, 0], [w * 0.35, 0.014, d * 0.76],
          0.002); for (let j = 0; j < 3; j++) k.at([-w * 0.1 + j * w * 0.1, 0.03, 0],
          () => HAND[LIST[(i * 3 + j) % 4]](k, d * 0.4), { rx: -90 }); }); });
    // Тумба, в которой ходят ящики, и мягкий ложемент под инструмент.
    for (const s of [-1, 1]) k.box("legs", [w * 0.24 + s * (w * 0.178 + 0.0115), h - top - pitch * n - 0.012, 0], [0.016, pitch * n + 0.012, d - 0.08], 0.002);
    if (p.vice !== false) k.at([-w * 0.34, h, d * 0.28], () => { k.cyl("accent", [0, 0, 0], 0.06, 0.02, { sides: 40 }); k.box("accent", [0, 0.02, -0.01], [0.1, 0.06, 0.12], 0.012); k.box("accent", [0, 0.06,
      -0.05], [0.13, 0.055, 0.03], 0.004); k.box("steel", [0, 0.09, -0.032], [0.13, 0.024, 0.006], 0.001); k.moves({ kind: "slide", shift: [0, 0, 0.06] }, [0, 0, 0.04], () => { k.box("accent", [0, 0.03, 0],
        [0.13, 0.085, 0.032], 0.006); k.box("steel", [0, 0.09, -0.018], [0.13, 0.024, 0.005], 0.001); k.cyl("steel", [0, 0.055, -0.1], 0.012, 0.21, { ...Z, sides: 20 }); k.tube("steel", [[-0.07, 0.055, 0.1], [0.07,
          0.055, 0.1]], 0.0055); for (const s of [-1, 1]) k.ball("steel", [s * 0.07, 0.055, 0.1], 0.0095); }); });
    if (p.lamp) { k.pipe("dark", [[w * 0.36, h, -d * 0.4], [w * 0.4, h + 0.36, -d * 0.36], [w * 0.2, h + 0.52, -d * 0.1]], 0.007, 0.02); k.at([w * 0.2, h + 0.48, -d * 0.1], () => k.lathe("dark", [0, 0, 0],
      [[0.07, 0], [0.05, 0.05], [0.015, 0.08], [0, 0.08]], { sides: 36 })); k.light([w * 0.2, h + 0.46, -d * 0.1], { power: 600, kelvin: 4000, down: true }); }
  },
  /** Шкаф на колёсах с выдвижными ящиками. */
  chest(k, { w, d, h }, p) {
    const base = 0.12;
    k.box("main", [0, base, -0.01], [w, h - base - 0.012, d - 0.03], 0.006);
    k.box("dark", [0, h - 0.013, 0], [w + 0.01, 0.013, d], 0.004);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { k.cyl("rubber", [x * w * 0.42 - 0.014, 0.05, z * d * 0.36], 0.05, 0.028, { ...X, sides: 32 }); k.box("steel", [x * w * 0.42, 0.05, z * d * 0.36], [0.042,
      0.072, 0.034], 0.003); }
    const n = p.drawers ?? 6;
    let y = base + 0.012;
    const unit = (h - base - 0.04) / (n + 1.6);
    for (let i = 0; i < n; i++) { const tall = unit * (i < 2 ? 1.8 : 1); k.moves({ kind: "slide", shift: [0, 0, d * 0.62], group: `d${i}` }, [0, y, 0], () => { k.box("main", [0, 0, d / 2 - 0.018], [w - 0.03,
      tall - 0.007, 0.02], 0.003); k.box("steel", [0, tall - 0.026, d / 2 - 0.005], [w - 0.05, 0.014, 0.012], 0.004); k.inside(() => { k.box("dark", [0, 0.004, 0.0095], [w - 0.05, tall * 0.4 + 0.004, d - 0.071],
        0.001); for (let j = 0; j < 5; j++) k.at([-w * 0.3 + j * w * 0.15, tall * 0.4 + 0.014, d * 0.14], () => HAND[["wrench", "driver", "pliers", "hammer", "knife"][j]](k, d * 0.42), { rx: -90 }); }); }); y += tall; }
    k.pipe("steel", [[w / 2, h * 0.86, -d * 0.36], [w / 2 + 0.05, h * 0.86, -d * 0.36], [w / 2 + 0.05, h * 0.86, d * 0.36], [w / 2, h * 0.86, d * 0.36]], 0.0105, 0.02);
  },
  /** Лестницы: стремянка, приставная, трансформер, табурет-ступенька. */
  ladder(k, { w, d, h }, p) {
    if (p.form === "lean") { for (const s of [-1, 1]) k.box("main", [s * w * 0.46, 0, 0], [0.024, h, 0.06], 0.004); for (let i = 1; i * 0.28 < h; i++) k.box("main", [0, i * 0.28 - 0.015, 0], [w * 0.9, 0.03,
      0.03], 0.005); for (const s of [-1, 1]) k.box("rubber", [s * w * 0.46, 0, 0], [0.034, 0.05, 0.07], 0.006); return; }
    const n = p.steps ?? Math.max(1, Math.round(h / 0.25) - 1);
    const lean = (Math.atan2(d * 0.42, h) * 180) / Math.PI;
    const long = Math.hypot(h, d * 0.42);
    k.at([0, h, 0], () => { for (const s of [-1, 1]) { k.box("main", [s * w * 0.45, -long, 0], [0.024, long, 0.055], 0.004); k.box("rubber", [s * w * 0.45, -long, 0], [0.034, 0.04, 0.065],
      0.005); } for (let i = 1; i <= n; i++) k.at([0, -long + (long * i) / (n + 0.25), 0.03], () => { k.box("main", [0, -0.012, 0], [w * 0.88, 0.024, 0.09], 0.004); for (let j = -3; j < 4; j++) k.box("dark", [0,
        0.0119, j * 0.011], [w * 0.84, 0.0014, 0.004], 0.0004); }, { rx: lean }); }, { rx: -lean });
    k.moves({ kind: "turn", axis: "x", angle: -lean * 2 + 1 }, [0, h, -0.02], () => k.at([0, 0, 0], () => { for (const s of [-1, 1]) { k.box("main", [s * w * 0.42, -long, 0], [0.02, long, 0.034],
      0.004); k.box("rubber", [s * w * 0.42, -long, 0], [0.03, 0.035, 0.044], 0.005); } for (const t of [0.25, 0.75]) k.box("main", [0, -long * t, 0], [w * 0.84, 0.02, 0.014], 0.002); }, { rx: lean }));
    k.box("accent", [0, h - 0.004, 0], [w, 0.022, 0.14], 0.008);
    if (p.rail) k.pipe("main", [[-w * 0.45, h, 0], [-w * 0.45, h + 0.5, 0], [w * 0.45, h + 0.5, 0], [w * 0.45, h, 0]], 0.0115, 0.05);
  },
  /** Малярное: валик с ванночкой, кисти, банки, скотч, мешок смеси. */
  paint(k, { w, d, h }, p) {
    if (p.form === "sack") { const n = p.n ?? 1; for (let i = 0; i < n; i++) k.at([0, (h / n) * i, 0], () => { k.cushion("paper", [0, 0, 0], [w, h / n, d], { r: 0.05, puff: [0.012, 0.02, 0.012],
      wrinkle: 0.006 }); k.box("accent", [0, h / n + 0.0235, 0], [w * 0.5, 0.0012, d * 0.4], 0); }, { ry: i % 2 ? 3 : -2 }); return; }
    if (p.form === "cans") { const n = p.n ?? 3; for (let i = 0; i < n; i++) k.at([-w / 2 + (w * (i + 0.5)) / n, 0, (i % 2) * d * 0.1], () => { const r = Math.min(w / n, d) * 0.45; const tall = h * [1, 0.7,
      0.84][i % 3]; k.cyl("metal", [0, 0, 0], r, tall * 0.96, { sides: 48 }); for (const y of [0, tall * 0.94]) k.tube("steel", ellipse(r, r, 48).map(([a, b]) => [a, y + 0.003, b]), 0.0032, { closed: true,
        sides: 8 }); k.lathe("paper", [0, tall * 0.18, 0], [[r + 0.0002, 0], [r + 0.0006, 0.0005], [r + 0.0006, tall * 0.58], [r + 0.0002, tall * 0.582]], {
          sides: 48 }); k.lathe(["accent", "main", "pipeblue"][i % 3], [0, tall * 0.4, 0], [[r + 0.0007, 0], [r + 0.001, 0.0005], [r + 0.001, tall * 0.2], [r + 0.0007, tall * 0.202]], {
            sides: 48 }); k.cyl(["accent", "main", "pipeblue"][i % 3], [0, tall * 0.955, 0], r * 0.86, 0.004, { sides: 44 }); k.tube("steel", Array.from({ length: 21 }, (_, j) => {
              const a = (j / 20) * Math.PI; return [Math.cos(a) * r * 1.02, tall * 0.8 - Math.sin(a) * r * 0.5, Math.sin(a) * r * 1.03]; }), 0.0018, { sides: 7 }); }); return; }
    k.sheet("dark", [0, 0, 0], (u, v) => { const e = Math.min(u, 1 - u, v, 1 - v); return [(v - 0.5) * w, 0.001 + (e < 0.02 ? h * 0.42 : u < 0.5 ? 0 : (u - 0.5) * h * 0.4), (0.5 - u) * d * 1]; }, 50,
      50, [d, w]);
    k.box("accent", [0, 0, d * 0.24], [w * 0.92, 0.006, d * 0.44], 0.001);
    k.at([0, h * 0.045 + 0.0265, -d * 0.1], () => { k.cyl("sheet", [-w * 0.34, 0, 0], 0.026, w * 0.68, { ...X, sides: 36, bevel: 0.004 }); k.pipe("steel", [[-w * 0.36, 0, 0], [w * 0.4, 0, 0], [w * 0.42, 0.02, -0.06], [0,
      0.05, -0.1], [0, 0.08, -0.17]], 0.0035, 0.02); k.tube("main", [[0, 0.078, -0.165], [0, 0.12, -0.28]], (t) => 0.0125 + 0.003 * Math.sin(t * Math.PI), { sides: 22 }); });
    for (const s of [0.28, 0.4]) k.at([w * s, 0.03, d * 0.52], () => { k.box("legs", [0, 0, 0.06], [0.02, 0.009, 0.14], 0.004); k.box("steel", [0, -0.002, -0.026], [0.046, 0.013, 0.036], 0.002); k.box("bark",
      [0, 0, -0.068], [0.044, 0.01, 0.05], 0.003); }, { ry: s * 40 - 10 });
  },
  /** Строительный пылесос, компрессор, сварка, генератор — приборы на полу. */
  machine(k, { w, d, h }, p) {
    if (p.form === "compressor") { k.lathe("main", [-w * 0.46, h * 0.34, 0], [[0, 0], [d * 0.3, 0.01], [d * 0.36, 0.05], [d * 0.36, w * 0.92 - 0.05], [d * 0.3, w * 0.92 - 0.01], [0, w * 0.92]], { ...X,
      sides: 56, smooth: 2 }); k.box("dark", [0, h * 0.62, 0], [w * 0.62, h * 0.24, d * 0.62], 0.02); for (let i = 0; i < 9; i++) k.box("steel", [-w * 0.2 + i * 0.016, h * 0.66, d * 0.312], [0.006, h * 0.15,
        0.006], 0.001); for (const s of [-1, 1]) { k.cyl("rubber", [-w * 0.3, h * 0.13, s * d * 0.42 - 0.016], h * 0.13, 0.032, { ...Z, sides: 40 }); k.lathe("steel", [w * (0.2 + s * 0.06), h * 0.74, d * 0.33],
          [[0, 0], [0.022, 0], [0.022, 0.012], [0, 0.012]], { ...Z, sides: 30 }); } k.box("steel", [w * 0.34, h * 0.09, 0], [0.04, h * 0.1, d * 0.4], 0.003); k.tube("steel", [[-w * 0.3, h * 0.13, -d * 0.44],
            [-w * 0.3, h * 0.13, d * 0.44]], 0.008); k.box("steel", [-w * 0.3, h * 0.12, 0], [0.04, h * 0.1, d * 0.3], 0.003); k.box("steel", [0, h * 0.54, 0], [w * 0.5, h * 0.09, d * 0.3],
              0.004); for (const s of [-1, 1]) k.tube("steel", [[w * (0.2 + s * 0.06), h * 0.74, d * 0.34], [w * (0.2 + s * 0.06), h * 0.74, d * 0.2]], 0.006); k.box("rubber", [w * 0.34, 0, 0], [0.05, h * 0.1,
                d * 0.5], 0.008); return k.pipe("steel", [[-w * 0.2, h * 0.84, 0],
            [-w * 0.36, h, 0], [w * 0.3, h, 0], [w * 0.2, h * 0.84, 0]], 0.011, 0.04); }
    if (p.form === "welder") { k.box("main", [0, 0.02, 0], [w, h * 0.8, d], 0.02, { steps: 5 }); k.box("dark", [0, h * 0.26, d / 2], [w * 0.86, h * 0.5, 0.004], 0.006); k.box("screen", [0, h * 0.56,
      d / 2 + 0.0022], [w * 0.4, h * 0.13, 0.001], 0); for (const s of [-1, 1]) { k.lathe("accent", [s * w * 0.24, h * 0.42, d / 2 + 0.002], [[0, 0], [0.02, 0], [0.018, 0.014], [0, 0.015]], { ...Z,
        sides: 28 }); k.cyl("steel", [s * w * 0.24, h * 0.14, d / 2], 0.0145, 0.016, { ...Z, sides: 24 }); k.curve(s > 0 ? "cord" : "pipered", [[s * w * 0.24, h * 0.14, d / 2 + 0.01], [s * w * 0.4, h * 0.05,
          d * 0.8], [s * w * 0.9, 0.01, d * 0.72], [s * w * 0.7, 0.01, d * 0.2]], 0.0065, { sides: 10 }); } return k.pipe("dark", [[0, h * 0.8, -d * 0.34], [0, h, -d * 0.26], [0, h, d * 0.26], [0, h * 0.8,
            d * 0.34]], 0.013, 0.03); }
    // Строительный пылесос.
    k.lathe("steel", [0, h * 0.12, 0], [[0, 0], [w * 0.4, 0], [w * 0.42, 0.01], [w * 0.42, h * 0.5]], { sides: 60 }); k.lathe("dark", [0, h * 0.6, 0], [[w * 0.4, 0], [w * 0.445, 0.004], [w * 0.445, h * 0.03],
      [w * 0.4, h * 0.034]], { sides: 60 }); k.lathe("main", [0, h * 0.62, 0], [[w * 0.42, 0], [w * 0.44, 0], [w * 0.44, h * 0.08], [w * 0.38, h * 0.24],
      [w * 0.2, h * 0.32], [0, h * 0.33]], { sides: 60, smooth: 2 }); k.pipe("dark", [[-w * 0.2, h * 0.9, 0], [-w * 0.18, h, 0], [w * 0.18, h, 0], [w * 0.2, h * 0.9, 0]], 0.013,
        0.03); for (let i = 0; i < 4; i++) k.at([0, 0, 0], () => { k.box("dark", [w * 0.38, h * 0.08, 0], [0.08, 0.04, 0.06], 0.012); k.cyl("rubber", [w * 0.42, 0.03, -0.012], 0.03, 0.024, { ...Z,
          sides: 24 }); }, { ry: 45 + i * 90 });
    k.moves(run({ kind: "show" }), [0, h * 0.72, w * 0.43], () => k.cyl("leaf", [0, 0, -0.012], 0.004, 0.014, { ...Z, sides: 14 }));
    return k.curve("smoke", [[0, h * 0.44, w * 0.4], [w * 0.1, h * 0.5, w * 0.8], [w * 0.7, h * 0.3, w * 0.7], [w * 0.8, 0.03, 0], [w * 0.5, 0.03, -w * 0.6]], 0.019, { sides: 20 });
  },
};
export function workshop(k, o, p) {
  (KINDS[p.kind] ?? KINDS.hand)(k, o, p);
}
