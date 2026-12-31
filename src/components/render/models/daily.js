/** Обиходные вещи: горшок, стульчик для кормления, вантуз, веник, прищепки, ножницы, очки, лупа, верхняя одежда, шапка, кукла, поводок, блокнот, бритва, рояль. */
import { PIANO_KEYS, pianoWing } from "../../../services/piano.js";
import { ellipse, roundedRect } from "../geometry.js";

const Z = { turn: [90, 0, 0] };
const X = { turn: [0, 0, -90] };
const TAU = Math.PI * 2;
const ringOf = (rx, ry, n = 48) => ellipse(rx, ry, n);
/** Кольцо в плоскости x–y. */
const hoop = (k, slot, [x, y, z], rx, ry, r, more = {}) => k.tube(slot, ringOf(rx, ry).map(([a, b]) => [x + a, y + b, z]), r, { closed: true, sides: 12, ...more });
/** Горизонтальное кольцо. */
const rim = (k, slot, [x, y, z], rx, rz, r, more = {}) => k.tube(slot, ringOf(rx, rz, 64).map(([a, b]) => [x + a, y, z + b]), r, { closed: true, sides: 14, ...more });
/** Замкнутая оболочка из сечений: at(u) → [y, полуширина, полуглубина, сдвиг z]. */
const shell = (k, slot, at, rows = 24, more = 0) => k.sheet(slot, [0, 0, 0], (u, v) => {
  const [y, rx, rz, z = 0] = at(u);
  const a = v * TAU;
  const fold = 1 + more * Math.cos(a * 11) * u;
  return [Math.cos(a) * rx * fold, y, z + Math.sin(a) * rz * fold];
}, rows, 72, [1, 1]);

const KINDS = {
  potty(k, { w, d, h }, p) {
    const seat = h * 0.72;
    const [rx, rz] = [w * 0.42, d * 0.44];
    k.slab("main", [0, 0, 0], ellipse(w * 0.46, d * 0.47), 0.014, { r: 0.006, steps: 4 });
    shell(k, "main", (u) => [0.008 + (seat - 0.02) * u, rx * (1.02 - 0.2 * Math.sin(u * Math.PI)), rz * (1.02 - 0.2 * Math.sin(u * Math.PI))]);
    shell(k, "accent", (u) => [seat * (0.3 + 0.68 * u), rx * (0.28 + 0.36 * Math.sqrt(u)), rz * (0.28 + 0.36 * Math.sqrt(u))]);
    k.slab("accent", [0, seat * 0.3, 0], ellipse(rx * 0.29, rz * 0.29, 48), 0.003, { r: 0.001 });
    // Сиденье: широкий мягкий ободок, спереди отбойник, сзади спинка.
    k.sheet("main", [0, 0, 0], (u, v) => { const [a, b] = [v * TAU, u * TAU]; const t = 0.81 + 0.19 * Math.cos(b); return [Math.cos(a) * rx * t, seat - 0.01 + Math.sin(b) * 0.013, Math.sin(a) * rz * t]; }, 20,
      72, [0.2, 1]);
    if (!p.lid) k.ball("main", [0, seat, d * 0.3], [w * 0.09, h * 0.13, d * 0.05], { sides: 32 });
    if (p.back !== false) k.sheet("main", [0, 0, 0], (u, v) => {
      const a = Math.PI * (1.18 + 0.64 * v);
      const [b, out] = [u * TAU, 0.92];
      const top = Math.max(0, Math.sin(Math.PI * v)) ** 0.45;
      return [Math.cos(a) * (rx * out + Math.cos(b) * 0.009), seat + (0.5 - 0.5 * Math.cos(u * TAU)) * (h - seat) * top, Math.sin(a) * (rz * out + Math.sin(b) * 0.009)];
    }, 28, 44, [0.2, 0.3]);
    if (p.handles) for (const s of [-1, 1]) k.pipe("accent", [[s * rx * 0.86, seat, d * 0.16], [s * (w / 2 - 0.012), seat + 0.05, d * 0.12], [s * (w / 2 - 0.012), seat + 0.05, -d * 0.08], [s * rx * 0.9, seat,
      -d * 0.12]], 0.0105, 0.02, { sides: 20 });
    if (p.lid) k.moves({ kind: "turn", axis: "x", angle: -80 }, [0, seat + 0.003, -d * 0.31], () => { k.ball("accent", [0, 0, d * 0.33], [rx * 0.97, h * 0.1, rz * 0.8], { sides: 64,
      from: 0.5 }); k.slab("accent", [0, -0.001, d * 0.33], ellipse(rx * 0.97, rz * 0.8), 0.003, { r: 0.001 });
      k.box("accent", [0, h * 0.09, d * 0.33], [w * 0.2, 0.014, 0.018], 0.006, { steps: 3 }); });
  },
  highchair(k, { w, d, h }, p) {
    const seat = h * 0.55;
    const [sw, sd] = [w * 0.62, d * 0.44];
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 0.025);
      k.tube("legs", [[x, 0.012, d / 2 - 0.03], [s * sw * 0.52, seat - 0.02, -d * 0.02]], 0.0145, { sides: 22 });
      k.tube("legs", [[x, 0.012, -d / 2 + 0.03], [s * sw * 0.52, seat - 0.02, -d * 0.1]], 0.0145, { sides: 22 });
      for (const z of [-1, 1]) p.wheels ? k.cyl("rubber", [x - 0.011, 0.024, z * (d / 2 - 0.03)], 0.023, 0.022, { ...X, sides: 32, bevel: 0.004 })
        : k.lathe("rubber", [x, 0, z * (d / 2 - 0.03)], [[0, 0], [0.02, 0], [0.019, 0.02], [0.014, 0.028], [0, 0.028]], { sides: 28 });
      k.box("main", [s * sw * 0.52, seat - 0.05, -d * 0.06], [0.03, 0.09, 0.13], 0.012, { steps: 4 });
      k.box("main", [s * (sw / 2 - 0.014), seat, d * 0.0], [0.028, h * 0.151, sd * 0.9], 0.013, { steps: 4 });
    }
    k.tube("legs", [[-w * 0.41, h * 0.17, -d * 0.36], [w * 0.41, h * 0.17, -d * 0.36]], 0.009, { sides: 16 });
    k.box("main", [0, seat - 0.022, 0], [sw, 0.03, sd], 0.014, { steps: 4 });
    k.at([0, seat, -sd * 0.44], () => {
      k.box("main", [0, 0, -0.012], [sw * 0.94, h * 0.42, 0.028], 0.013, { steps: 4 });
      if (p.cushion !== false) {
        k.cushion("accent", [0, 0.05, 0.022], [sw * 0.8, h * 0.35, 0.036], { r: 0.017, puff: [0.004, 0.004, 0.01], piping: true });
        k.cushion("accent", [0, 0.008, sd * 0.44], [sw * 0.8, 0.034, sd * 0.82], { r: 0.016, puff: [0.004, 0.008, 0.004], piping: true });
      }
      if (p.belt !== false) {
        const back = p.cushion === false ? 0.004 : 0.047;
        for (const s of [-1, 1]) k.sheet("dark", [0, 0, 0], (u, v) => [s * (0.062 - 0.045 * u) + (v - 0.5) * 0.022, h * 0.32 - h * 0.23 * u, back + (0.132 - back) * u ** 1.6], 18, 2, [0.3, 0.022]);
        k.box("print", [0, h * 0.075, 0.13], [0.052, 0.034, 0.013], 0.005, { steps: 3 });
        k.sheet("dark", [0, 0, 0], (u, v) => [(v - 0.5) * 0.024, h * 0.08 - (h * 0.08 - (p.cushion === false ? 0.012 : 0.045)) * u, 0.134 + 0.05 * u], 8, 2, [0.1, 0.024]);
      }
    }, { rx: -7 });
    // Подставка для ног на двух тягах.
    for (const s of [-1, 1]) k.box("main", [s * sw * 0.3, h * 0.29, d * 0.2], [0.022, seat - h * 0.29 - 0.015, 0.012], 0.004);
    k.box("main", [0, h * 0.28, d * 0.25], [sw * 0.78, 0.016, d * 0.17], 0.007, { steps: 3 });
    for (let i = 0; i < 4; i++) k.box("rubber", [0, h * 0.28 + 0.0154, d * 0.2 + i * 0.026], [sw * 0.6, 0.0016, 0.007], 0.0006);
    if (p.tray !== false) k.moves({ kind: "slide", shift: [0, 0, d * 0.16] }, [0, seat + h * 0.15, d * 0.18], () => {
      const edge = roundedRect(w * 0.88, d * 0.42, 0.07, 14);
      k.slab("main", [0, 0, 0], edge, 0.012, { r: 0.005, steps: 4 });
      k.tube("main", edge.map(([x, z]) => [x * 0.965, 0.015, z * 0.94]), 0.0085, { closed: true, sides: 14 });
      hoopFlat(k, "main", [w * 0.27, 0.0122, -d * 0.06], 0.036);
      if (p.meal) {
        k.lathe("accent", [-w * 0.08, 0.0118, 0.01], [[0, 0], [0.036, 0], [0.066, 0.034], [0.0635, 0.035], [0.034, 0.004], [0, 0.004]], { sides: 56 });
        k.lathe("wax", [-w * 0.08, 0.014, 0.01], [[0, 0], [0.034, 0], [0.052, 0.02], [0, 0.023]], { sides: 48, smooth: 2 });
        k.lathe("clearware", [w * 0.27, 0.0122, -d * 0.06], [[0, 0], [0.026, 0], [0.031, 0.075], [0.029, 0.075], [0.0245, 0.004], [0, 0.004]], { sides: 48 });
        k.box("metal", [w * 0.1, 0.0125, 0.02], [0.008, 0.002, 0.1], 0.0008); k.ball("metal", [w * 0.1, 0.0138, -0.034], [0.012, 0.0025, 0.018], { sides: 24 });
      }
    });
  },
  plunger(k, { w, h }, p) {
    const r = w / 2 - (p.holder ? 0.008 : 0);
    const cup = h * 0.24;
    const y = p.holder ? 0.012 : 0;
    if (p.holder) k.lathe("accent", [0, 0, 0], [[0, 0], [w * 0.47, 0], [w * 0.5, 0.006], [w * 0.5, 0.045], [w * 0.485, 0.045], [w * 0.48, 0.01], [0, 0.009]], { sides: 64 });
    if (p.form === "bellows") k.lathe("main", [0, y, 0], [[r * 0.5, 0], [r * 0.62, 0], ...Array.from({ length: 25 }, (_, i) => [r * (0.8 + 0.17 * Math.cos((i / 24) * TAU * 4)), cup * (0.08 + 0.86 * (i / 24))]),
      [0.022, cup * 1.02],
      [0, cup * 1.04]], { sides: 72 });
    else k.lathe("main", [0, y, 0], [[r * 0.94, 0], [r, 0.003], [r, 0.009], [r * 0.93, 0.013], [r * 0.9, cup * 0.35], [r * 0.7, cup * 0.72], [r * 0.4, cup * 0.9], [0.021, cup * 0.96], [0.021, cup * 1.2], [0,
      cup * 1.2]], { sides: 72, smooth: 2 });
    k.lathe("legs", [0, y + cup * 1.02, 0], [[0, 0], [0.0125, 0], [0.0125, h - y - cup * 1.02 - 0.05], [0.0115, h - y - cup * 1.02 - 0.045], [0.0115, h - y - cup * 1.02], [0, h - y - cup * 1.02]], { sides: 32 });
    k.lathe("accent", [0, h - 0.055, 0], [[0, 0], [0.0135, 0], [0.0145, 0.012], [0.0165, 0.04], [0.012, 0.053], [0, 0.055]], { sides: 32, smooth: 2 });
    if (p.loop !== false) hoop(k, "rope", [0, h - 0.004, 0], 0.013, 0.02, 0.0018);
  },
  /** Веник: пучок стеблей расходится веером, перевязан и собран у рукояти. */
  besom(k, { w, d, h }, p) {
    const long = p.form === "long";
    const tie = h * (long ? 0.38 : 0.6);
    const n = 210;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996;
      const q = Math.sqrt((i + 0.5) / n);
      const [x, z] = [Math.cos(a) * q, Math.sin(a) * q];
      const bow = 0.006 * Math.sin(i * 1.7);
      k.tube(i % 5 ? "grass" : "fringe", [[x * 0.016, tie * 1.06, z * 0.014], [x * w * 0.2 + bow, tie * 0.62, z * d * 0.24], [x * w * 0.38, tie * 0.28, z * d * 0.38 + bow], [x * w * 0.49,
        0.0015 + 0.012 * Math.abs(Math.sin(i * 3.1)), z * d * 0.47]], 0.0013, { sides: 5 });
    }
    // Полуширина пучка на высоте y — по тем же точкам, через которые идут стебли.
    const girth = (y, near, full) => { const t = y / tie; const at = [[1.06, near], [0.62, full * 0.4], [0.28, full * 0.76], [0, full * 0.96]]; const i = t > 0.62 ? 0 : t > 0.28 ? 1 : 2; const [a, b] = [at[i],
      at[i + 1]]; return a[1] + ((b[1] - a[1]) * (a[0] - t)) / (a[0] - b[0]); };
    for (const y of [0.95, 0.72, ...(p.rows === 4 ? [0.52, 0.34] : [0.52])]) {
      rim(k, "accent", [0, tie * y, 0], girth(tie * y, 0.016, w * 0.5), girth(tie * y, 0.014, d * 0.49), 0.0026, { sides: 10 });
    }
    k.lathe("grass", [0, tie * 0.96, 0], [[0, 0], [0.022, 0], [0.021, h * 0.05], [0.0165, h * 0.09], [0, h * 0.09]], { sides: 40 });
    for (let i = 0; i < 7; i++) rim(k, "accent", [0, tie * 0.98 + i * 0.0042, 0], 0.0222, 0.0222, 0.0022, { sides: 10 });
    k.lathe(long ? "legs" : "grass", [0, tie, 0], [[0, 0], [0.0145, 0], [0.0135, h - tie - 0.012], [0.009, h - tie - 0.002], [0, h - tie]], { sides: 32 });
    if (p.loop !== false) hoop(k, "accent", [0, h - 0.002, 0], 0.012, 0.018, 0.0018);
    if (p.pan) k.at([w * 0.5 + 0.12, 0, 0.02], () => {
      k.box("main", [0, 0, 0], [0.24, 0.003, 0.2], 0.001); k.box("main", [0, 0, -0.1], [0.24, 0.055, 0.004], 0.0015);
      for (const s of [-1, 1]) k.at([s * 0.119, 0, -0.02], () => k.box("main", [0, 0, 0], [0.003, 0.03, 0.164], 0.001));
      k.box("rubber", [0, 0, 0.1], [0.24, 0.004, 0.012], 0.0015); k.box("main", [0, 0.03, -0.17], [0.03, 0.016, 0.15], 0.007, { steps: 3 });
    });
  },
  /** Прищепки в корзинке: две ножки и пружина у каждой. */
  pegs(k, { w, d, h }, p) {
    const tall = h * 0.62;
    if (p.form === "bag") shell(k, "accent", (u) => [tall * u, w * (0.36 + 0.13 * Math.sin(u * 2.4)), d * (0.36 + 0.13 * Math.sin(u * 2.4))], 20, 0.03);
    else {
      const rows = 9;
      for (let i = 0; i < rows; i++) { const t = i / (rows - 1); const q = 0.42 + 0.06 * t; k.tube("accent", ringOf(w * q, d * q, 120).map(([x, z], j) => {
        const s = 1 + 0.02 * ((j + i * 5) % 10 < 5 ? 1 : -1); return [x * s, 0.005 + t * (tall - 0.01), z * s]; }),
        tall / rows * 0.52, { closed: true, sides: 8 }); }
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; k.tube("accent", [[Math.cos(a) * w * 0.415, 0.002, Math.sin(a) * d * 0.415], [Math.cos(a) * w * 0.475, tall, Math.sin(a) * d * 0.475]], 0.0028, {
        sides: 8 }); }
      rim(k, "accent", [0, tall, 0], w * 0.485, d * 0.485, 0.0055);
    }
    k.slab("accent", [0, 0.002, 0], ellipse(w * 0.4, d * 0.4), 0.004, { r: 0.001 });
    k.ball("accent2", [0, tall * 0.42, 0], [w * 0.45, tall * 0.3, d * 0.45], { sides: 48 });
    const n = p.n ?? 18;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996;
      const q = Math.sqrt((i + 0.4) / n) * 0.62;
      const slot = p.mixed ? ["main", "pipeblue", "leaf", "uiamber"][i % 4] : "main";
      k.at([Math.cos(a) * w * 0.42 * q, tall * (n > 8 ? 0.72 : 0.35) + (1 - q) * h * 0.24 + (i % 3) * 0.008, Math.sin(a) * d * 0.42 * q], () => {
        for (const s of [-1, 1]) k.at([s * 0.0045, 0, 0], () => k.box(slot, [0, -0.036, 0], [0.0062, 0.072, 0.0095], 0.0014, { steps: 2 }), { rz: s * 4 });
        k.cyl("steel", [0, 0.006, -0.0065], 0.0052, 0.013, { ...Z, sides: 20 });
      }, { ry: i * 67, rx: 48 + (i % 4) * 11, rz: (i % 5) * 14 - 28 });
    }
    if (p.handle !== false) k.curve("accent", [[-w * 0.47, tall, 0], [-w * 0.38, h * 0.92, 0], [0, h - 0.004, 0], [w * 0.38, h * 0.92, 0], [w * 0.47, tall, 0]], 0.0042, { sides: 14 });
  },
  scissors(k, { w, d, h }, p) {
    const t = h * 0.4;
    const pivot = -d * 0.04;
    if (p.case) k.at([w * 0.95, 0, -d * 0.1], () => k.slab("legs", [0, 0, 0], [[-w * 0.26, d * 0.3], [w * 0.26, d * 0.3], [w * 0.1, -d * 0.36], [-w * 0.1, -d * 0.36]], h * 0.8, { r: 0.002 }));
    const half = (s) => () => {
      k.slab("metal", [0, s > 0 ? 0 : t, 0], [[-s * 0.007, 0.012], [s * 0.0075, 0.012], [s * 0.0075, -d * 0.1], [s * 0.001, -d * 0.45], [-s * 0.0035, -d * 0.44], [-s * 0.007, -d * 0.08]], t, { r: 0.0004, steps: 1 });
      const grip = p.form === "tailor" && s > 0 ? [w * 0.24, d * 0.18] : [w * 0.19, d * 0.125];
      k.tube("main", ellipse(...grip, 56).map(([x, z]) => [-s * w * 0.27 + x, h * 0.5, d * 0.5 - grip[1] - 0.004 - pivot + z]), h * 0.42, { closed: true, sides: 14 });
      k.curve("main", [[0, h * 0.5, 0.006], [-s * w * 0.05, h * 0.5, d * 0.09], [-s * w * 0.13, h * 0.5, d * 0.52 - grip[1] * 2 - pivot]], h * 0.44, { sides: 14 });
    };
    k.at([0, 0, pivot], () => { for (const s of [-1, 1]) k.moves({ kind: "turn", axis: "y", angle: -s * 14 }, [0, 0, 0], half(s)); k.cyl("steel", [0, -0.0002, 0], 0.0052, h * 0.92, { sides: 28, bevel: 0.0006 }); });
  },
  glasses(k, { w, d, h }, p) {
    const lens = p.form === "square" ? roundedRect(w * 0.41, h * 0.86, 0.011, 10) : p.form === "aviator"
      ? ellipse(w * 0.21, h * 0.45, 56).map(([x, y]) => [x * (y < 0 ? 0.68 + 0.32 * Math.sqrt(1 + y / (h * 0.46)) : 1), y]) : ellipse(w * 0.195, h * 0.46, 56);
    const front = d / 2 - 0.006;
    for (const s of [-1, 1]) {
      const contour = lens.map(([x, y]) => [s * (w * 0.265 + x), h * 0.5 + y]);
      k.tube("main", contour.map(([x, y]) => [x, y, front]), p.thin ? 0.0011 : 0.0024, { closed: true, sides: 12 });
      k.plate(p.sun ? "smoke" : "clearware", [0, 0, front - 0.0009], contour, 0.0018, { r: 0.0003 });
      k.box("steel", [s * w * 0.477, h * 0.6, front - 0.004], [0.004, 0.008, 0.009], 0.0008);
      k.moves({ kind: "turn", axis: "y", angle: s * 84 }, [s * w * 0.48, h * 0.64, front - 0.006], () => k.curve("main", [[0, 0, 0], [0, 0.0005, -d * 0.45], [-s * 0.002, -0.002, -d * 0.74], [-s * 0.004,
        -h * 0.46, -d * 0.93]], p.thin ? 0.0012 : 0.0023, { sides: 12 }));
      k.ball("clearware", [s * 0.0105, h * 0.42, front - 0.007], [0.002, 0.006, 0.0035], { sides: 16 });
    }
    k.curve("main", [[-w * 0.075, h * 0.62, front], [0, h * 0.7, front + 0.0015], [w * 0.075, h * 0.62, front]], p.thin ? 0.0011 : 0.0024, { sides: 12 });
    if (p.case) k.at([0, 0, -d * 0.5 - 0.055], () => { k.box("accent", [0, 0, 0], [w * 1.12, 0.022, 0.066], 0.0105, { steps: 5 });
      k.moves({ kind: "turn", axis: "x", angle: -100 }, [0, 0.0222, -0.032], () => k.box("accent", [0, 0, 0.032], [w * 1.12, 0.022, 0.066], 0.0105, { steps: 5 })); });
  },
  magnifier(k, { w, d, h }, p) {
    const r = w / 2 - 0.004;
    const z = -d / 2 + w / 2;
    k.at([0, h / 2, z], () => {
      rim(k, "metal", [0, 0, 0], r, r, 0.0038);
      k.lathe("clearware", [0, 0, 0], [[0, -0.0036], [r * 0.6, -0.0024], [r, -0.0004], [r, 0.0004], [r * 0.6, 0.0024], [0, 0.0036]], { sides: 64, smooth: 2 });
      if (p.lamp) for (let i = 0; i < 6; i++) k.ball("glow", [Math.cos((i / 6) * TAU) * (r - 0.004), -0.003, Math.sin((i / 6) * TAU) * (r - 0.004)], [0.0018, 0.0012, 0.0018], { sides: 12 });
    });
    k.cyl("metal", [0, h / 2, z + r], 0.0045, 0.02, { ...Z, sides: 24 });
    k.lathe("main", [0, h / 2, z + r + 0.016], [[0, 0], [0.0062, 0], [0.0068, 0.008], [h * 0.42, (d - w) * 0.55], [h * 0.36, (d - w) * 0.9], [0, (d - w) * 0.92]], { ...Z, sides: 36, smooth: 2 });
    if (p.pouch) k.at([w * 1.05, 0, -d * 0.12], () => k.slab("accent", [0, 0, 0], roundedRect(w * 1.05, w * 1.1, 0.012), 0.006, { r: 0.0025 }));
  },
  /** Верхняя одежда на плечиках: плечи, рукава, полы, застёжка. */
  coat(k, { w, d, h }, p) {
    const back = -d / 2;
    const zc = back + 0.02 + d * 0.4;
    const deep = d * 0.36;
    const down = p.form === "down";
    k.lathe("metal", [0, h * 0.985, back], [[0, 0], [0.018, 0], [0.018, 0.005], [0, 0.006]], { ...Z, sides: 32 });
    k.tube("metal", [[0, h * 0.985, back + 0.004], [0, h * 0.985, zc]], 0.0055, { sides: 16 });
    k.curve("metal", [[0, h * 0.91, zc], [0, h * 0.945, zc], [0.018, h * 0.965, zc], [0.012, h * 0.985 + 0.009, zc], [-0.012, h * 0.985 + 0.007, zc], [-0.018, h * 0.975, zc]], 0.0026, { sides: 12 });
    k.curve("legs", [[-w * 0.27, h * 0.82, zc], [-w * 0.14, h * 0.868, zc], [0, h * 0.912, zc], [w * 0.14, h * 0.868, zc], [w * 0.27, h * 0.82, zc]], 0.0095, { sides: 16 });
    const quilt = (u) => (down ? 1 + 0.12 * Math.abs(Math.sin(u * Math.PI * 9)) : 1);
    const body = (u, v, lift = 0) => {
      const a = v * TAU;
      const shoulder = Math.min(1, u * 9) ** 0.55;
      const half = w * (0.09 + 0.24 * shoulder + 0.045 * u) + lift;
      const fold = 1 + (down ? 0 : 0.035) * u * Math.cos(a * 7 + 0.8);
      return [Math.cos(a) * half * fold, h * (0.915 - 0.055 * shoulder - 0.86 * u), zc + Math.sin(a) * (deep * (0.45 + 0.5 * shoulder + 0.05 * u) * quilt(u) * fold + lift)];
    };
    k.sheet("main", [0, 0, 0], (u, v) => body(u, v), down ? 60 : 44, 112, [h, w * 2]);
    k.sheet("accent", [0, 0, 0], (u, v) => { const [x, y, z] = body(u, 1 - v, -0.004); return [x, y, z]; }, 44, 96, [h, w * 2]);
    for (const s of [-1, 1]) {
      const arm = (u, v) => { const a = v * TAU; const r = (0.064 - 0.014 * u) * quilt(u * 0.75) * Math.min(1, u * 9 + 0.02) ** 0.5; const t = Math.min(1,
        u * 2.6); return [s * (w * 0.2 + (w * 0.3 - 0.064) * (t * (2 - t)) ** 0.8) + Math.cos(a) * r * 0.86, h * (0.872 - 0.02 * t - 0.5 * u) + 0.03 * (1 - u) * Math.cos(a) * -s, zc + 0.01 * u + Math.sin(a) * r]; };
      k.sheet("main", [0, 0, 0], arm, down ? 40 : 30, 44, [h * 0.5, 0.36]);
      k.tube("accent", Array.from({ length: 33 }, (_, i) => arm(0.99, i / 32)), 0.0045, { sides: 10 });
      if (p.hood) continue;
      // Лацканы или стойка.
      const lapel = down ? 0.02 : 0.055;
      k.sheet(down ? "main" : "accent", [0, 0, 0], (u, v) => { const [, y, z] = body(0.01 + u * (down ? 0.05 : 0.34), 0.25); return [s * (0.006 + v * (lapel + 0.03) * Math.sin(Math.min(1,
        u * 1.15 + 0.12) * Math.PI) ** 0.6), y + (1 - u) * 0.012, z + 0.002 + 0.01 * Math.sin(v * Math.PI)]; }, 20, 8, [0.3, 0.08]);
    }
    if (p.hood) k.sheet("accent", [0, 0, 0], (u, v) => { const a = Math.PI * (0.62 + 1.76 * v); const lean = Math.max(0,
      -Math.sin(a)); const b = u * TAU; const t = 0.028 + 0.03 * lean; return [Math.cos(a) * (0.092 + t * Math.cos(b)), h * 0.905 + Math.sin(b) * (0.03 + 0.035 * lean) - 0.035 * lean,
        zc + Math.sin(a) * (0.068 + 0.02 * lean + t * Math.cos(b))]; }, 28, 56, [0.3, 0.3]);
    else k.sheet("main", [0, 0, 0], (u, v) => { const a = Math.PI * (1.02 + 0.96 * v); return [Math.cos(a) * (w * 0.1 + 0.006 * u), h * (0.905 + 0.035 * u), zc + Math.sin(a) * deep * 0.52]; }, 6, 36, [0.05, 0.3]);
    // Застёжка: молния у куртки, пуговицы у пальто.
    if (down || p.zip) for (let i = 0; i < 40; i++) { const u = 0.03 + i * 0.0238; const [, y, z] = body(u, 0.25); k.box("metal", [0, y, z + 0.001], [0.008, 0.0045, 0.0025], 0.0006, { steps: 1 }); }
    else for (let i = 0; i < 4; i++) { const [, y, z] = body(0.36 + i * 0.13, 0.25); k.lathe("legs", [0.012, y, z - 0.0005], [[0, 0], [0.0105, 0], [0.0115, 0.002], [0.0095, 0.004], [0.007, 0.003], [0, 0.003]], {
      ...Z, sides: 28 }); }
    for (const s of [-1, 1]) { const [x, y, z] = body(0.62, 0.25 - s * 0.075); k.at([x, y, z + 0.002], () => k.box("main", [0, 0, 0], [w * 0.13, 0.02, 0.008], 0.003), { rz: s * 14, ry: s * 12 }); }
    if (p.scarf) {
      k.sheet("accent2", [0, 0, 0], (u, v) => { const [a, b] = [v * TAU, u * TAU]; return [Math.cos(a) * (0.085 + 0.021 * Math.cos(b)), h * 0.9 + Math.sin(b) * 0.026 - 0.012 * Math.sin(a),
        zc + Math.sin(a) * (0.06 + 0.021 * Math.cos(b))]; }, 20, 56, [0.15, 0.5]);
      for (const s of [-1, 1]) { const long = s > 0 ? 0.36 : 0.28; const place = (u) => { const on = Math.min(1, u * 4); return (zc + 0.068) * (1 - on) + (body(0.02 + u * long, 0.25)[2] + 0.013) * on; };
        k.sheet("accent2", [0, 0, 0], (u, v) => [s * 0.045 + (v - 0.5) * 0.074, body(0.02 + u * long, 0.25)[1], place(u) + 0.003 * Math.sin(v * 9)], 24, 12, [0.4, 0.08]);
        for (let i = 0; i < 9; i++) k.tube("accent2", [[s * 0.045 - 0.033 + i * 0.0083, body(0.02 + long, 0.25)[1], place(1)], [s * 0.045 - 0.033 + i * 0.0083, body(0.02 + long, 0.25)[1] - 0.03, place(1)]],
          0.0016, { sides: 6 }); }
    }
  },
  /** Головной убор: вязаная шапка, шляпа с полями, бейсболка. */
  hat(k, { w, d, h }, p) {
    const form = p.form ?? "knit";
    if (form === "knit") {
      const r = w / 2 - 0.004;
      k.sheet("main", [0, 0, 0], (u, v) => { const a = v * TAU; const q = Math.cos(u * Math.PI * 0.5) ** 0.62; const rib = 1 + 0.012 * Math.cos(a * 44); return [Math.cos(a) * r * 0.95 * q * rib,
        h * 0.12 + h * (p.pompom === false ? 0.86 : 0.66) * Math.sin(u * Math.PI * 0.5), Math.sin(a) * (d / 2 - 0.004) * 0.95 * q * rib]; }, 26, 264, [h, 0.8]);
      k.sheet("accent", [0, 0, 0], (u, v) => { const [a, b] = [v * TAU, u * TAU]; const rib = 1 + 0.015 * Math.cos(a * 44); const t = 0.962 + 0.038 * Math.cos(b); return [Math.cos(a) * r * t * rib,
        h * 0.17 + Math.sin(b) * h * 0.165, Math.sin(a) * (d / 2 - 0.004) * t * rib]; }, 16, 264, [0.1, 0.8]);
      if (p.pompom !== false) { const y = h - h * 0.15; for (let i = 0; i < 260; i++) { const t = Math.acos(1 - (2 * (i + 0.5)) / 260); const a = i * 2.39996; const v = [Math.sin(t) * Math.cos(a), Math.cos(t),
        Math.sin(t) * Math.sin(a)];
        k.tube("accent", [[v[0] * 0.006, y + v[1] * 0.006, v[2] * 0.006], [v[0] * h * 0.15, y + v[1] * h * 0.15, v[2] * h * 0.15]], 0.0016, { sides: 5 }); } }
    } else if (form === "cap") {
      const [r, z] = [w * 0.47, -d * 0.16];
      k.sheet("main", [0, 0, z], (u, v) => { const a = v * TAU; const q = Math.cos(u * Math.PI * 0.5) ** 0.72 * (1 - 0.008 * Math.abs(Math.cos(a * 3)) ** 24); return [Math.cos(a) * r * q,
        0.03 + (h - 0.036) * Math.sin(u * Math.PI * 0.5), Math.sin(a) * r * q * 1.03]; }, 26, 144, [h, 0.6]);
      k.ball("main", [0, h - 0.007, z], [0.008, 0.005, 0.008], { sides: 24 });
      const peak = (lift) => (u, v) => { const a = Math.PI * (0.12 + 0.76 * v); const out = 1 + u * 0.98 * Math.sin(Math.PI * v) ** 0.55; return [Math.cos(a) * r * (0.99 + 0.12 * u * Math.sin(Math.PI * v)),
        0.032 + lift - 0.012 * u * u - 0.02 * Math.cos(a) ** 2 * u, z + Math.sin(a) * r * 1.02 * out]; };
      k.sheet("accent", [0, 0, 0], peak(0.0025), 18, 48, [0.1, 0.2]); k.sheet("accent", [0, 0, 0], (u, v) => peak(-0.0015)(u, 1 - v), 18, 48, [0.1, 0.2]);
      k.tube("accent", Array.from({ length: 49 }, (_, i) => { const [x, y, q] = peak(0.0005)(1, i / 48); return [x, y, q]; }), 0.0026, { sides: 10 });
      if (p.badge !== false) k.at([0, h * 0.42, z + r * 1.02], () => k.box("accent2", [0, 0, 0], [0.05, 0.034, 0.005], 0.002), { rx: -14 });
    } else {
      const dome = Math.min(w, d) * 0.29;
      const brim = (lift) => (u, v) => { const a = v * TAU; const q = dome * 0.96 + (w / 2 - dome * 0.96) * u; return [Math.cos(a) * q, 0.012 + lift + 0.016 * u * u * Math.cos(a) ** 2,
        Math.sin(a) * q * (d / w) * 1.02]; };
      k.sheet("main", [0, 0, 0], (u, v) => brim(0.0012)(1 - u, v), 14, 96, [0.2, 1]); k.sheet("main", [0, 0, 0], brim(-0.0012), 14, 96, [0.2, 1]);
      k.tube("main", Array.from({ length: 96 }, (_, i) => brim(0)(1, i / 96)), 0.0022, { closed: true, sides: 10 });
      k.sheet("main", [0, 0, 0], (u, v) => { const a = v * TAU; const side = Math.min(1, u / 0.62); const top = Math.max(0,
        (u - 0.62) / 0.38); const q = dome * (1 - 0.1 * side) * (1 - top); const dent = 0.028 * Math.exp(-((Math.cos(a) * q) ** 2) / 0.0006) * (0.25 + 0.75 * top);
        return [Math.cos(a) * q, 0.012 + (h - 0.014) * side + (top ? 0.004 * Math.sin(top * Math.PI) : 0) - (side === 1 ? dent : 0), Math.sin(a) * q * 1.16]; }, 40, 96, [h, 0.6]);
      if (p.band !== false) { k.sheet("accent", [0, 0, 0], (u, v) => { const a = v * TAU; const q = dome * (1 - 0.1 * (0.02 + u * 0.26)) + 0.0016; return [Math.cos(a) * q, 0.014 + h * 0.26 * u,
        Math.sin(a) * q * 1.16]; }, 3, 96, [0.03, 0.6]);
        k.box("accent", [dome * 0.99, 0.018, 0], [0.006, h * 0.23, 0.04], 0.002); }
    }
  },
  doll(k, { w, d, h }, p) {
    const head = h * 0.13;
    const neck = h * 0.7;
    for (const s of [-1, 1]) {
      k.lathe("skin", [s * w * 0.15, h * 0.05, 0], [[0, 0], [w * 0.075, 0], [w * 0.085, h * 0.16], [w * 0.1, h * 0.34], [0, h * 0.35]], { sides: 32 });
      k.lathe("ceramic", [s * w * 0.15, h * 0.06, 0], [[w * 0.082, 0], [w * 0.088, h * 0.05], [w * 0.098, h * 0.055], [w * 0.094, h * 0.062], [w * 0.08, h * 0.06]], { sides: 32 });
      k.ball("accent2", [s * w * 0.15, h * 0.032, d * 0.1], [w * 0.105, h * 0.033, d * 0.26], { sides: 32 }); k.box("accent2", [s * w * 0.15, 0, d * 0.08], [w * 0.2, h * 0.012, d * 0.5], 0.002);
      k.at([s * w * 0.2, neck - h * 0.02, 0], () => { k.ball("main", [s * w * 0.05, -h * 0.03, 0], [w * 0.12, h * 0.045, w * 0.11], { sides: 32 }); k.lathe("skin", [s * w * 0.07, -h * 0.26, 0], [[0, 0],
        [w * 0.05, 0.002], [w * 0.055, h * 0.12], [w * 0.062, h * 0.22], [0, h * 0.22]], { sides: 28 });
        k.ball("skin", [s * w * 0.07, -h * 0.27, 0], [w * 0.06, h * 0.025, w * 0.05], { sides: 24 }); }, { rz: s * 13 });
    }
    k.sheet("main", [0, 0, 0], (u, v) => { const a = v * TAU; const waist = Math.min(1, u / 0.36); const skirt = Math.max(0,
      (u - 0.36) / 0.64); const q = w * (0.15 + 0.07 * Math.sin(waist * Math.PI) + 0.27 * skirt ** 0.8); const fold = 1 + 0.07 * skirt * Math.cos(a * 12); return [Math.cos(a) * q * fold, neck - u * h * 0.44,
        Math.sin(a) * q * 0.86 * fold]; }, 36, 120, [h * 0.4, 0.4]);
    if (p.apron !== false) k.sheet("accent2", [0, 0, 0], (u, v) => { const a = Math.PI * (0.3 + 0.4 * v); const q = w * (0.155 + 0.27 * u ** 0.8) * 1.075; return [Math.cos(a) * q, neck - h * (0.165 + 0.2 * u),
      Math.sin(a) * q * 0.9]; }, 18, 20, [0.1, 0.1]);
    k.lathe("ceramic", [0, h * 0.36, 0], [[0, 0], [w * 0.26, 0], [w * 0.24, h * 0.06], [w * 0.15, h * 0.19], [0, h * 0.19]], { sides: 40 });
    rim(k, "accent2", [0, neck - h * 0.16, 0], w * 0.158, w * 0.14, h * 0.009);
    rim(k, "ceramic", [0, neck + 0.001, 0], w * 0.13, w * 0.12, h * 0.012);
    k.cyl("skin", [0, neck - h * 0.01, 0], w * 0.07, h * 0.06, { sides: 28 });
    const y = neck + h * 0.04 + head;
    k.ball("skin", [0, y, 0], [head * 0.96, head, head * 0.94], { sides: 56, rows: 36 });
    for (const s of [-1, 1]) { k.ball("dark", [s * head * 0.36, y + head * 0.06, head * 0.84], [head * 0.085, head * 0.12, head * 0.05], { sides: 20 }); k.ball("ceramic", [s * head * 0.33, y + head * 0.11,
      head * 0.888], [head * 0.026, head * 0.03, head * 0.02], { sides: 12 });
      k.ball("bloom", [s * head * 0.52, y - head * 0.22, head * 0.755], [head * 0.13, head * 0.09, head * 0.03], { sides: 20 }); }
    k.curve("pipered", [[-head * 0.18, y - head * 0.36, head * 0.875], [0, y - head * 0.44, head * 0.86], [head * 0.18, y - head * 0.36, head * 0.875]], head * 0.03, { sides: 10 });
    // Волосы: шапка и пряди, косы или распущенные.
    k.at([0, y, 0], () => k.ball("accent", [0, 0, 0], [head * 1.07, head * 1.09, head * 1.05], { sides: 48, from: 0.5 }), { rx: -30 });
    const strand = (path, r) => k.curve("accent", path, r, { sides: 10 });
    if (p.hair === "loose") for (let i = 0; i < 22; i++) { const a = Math.PI * (0.96 + 1.08 * (i / 21)); const [c, s] = [Math.cos(a), Math.sin(a)]; strand([[c * head * 0.9, y + head * 0.5, s * head * 0.9],
      [c * head * 1.1, y - head * 0.3, s * head * 1.08], [c * head * 1.15, y - head * 1.7 - (i % 3) * 0.006, s * head * 1.1]], head * 0.13); }
    else for (const s of [-1, 1]) { for (let j = 0; j < 8; j++) k.ball("accent", [s * head * (1.04 + j * 0.035), y - head * (0.1 + j * 0.24), -head * 0.12 + (j % 2) * head * 0.05], [head * 0.17, head * 0.17,
      head * 0.16], { sides: 22 }); k.ball("accent2", [s * head * 1.3, y - head * 1.9, -head * 0.1], [head * 0.15, head * 0.06, head * 0.15], { sides: 20 });
      k.ball("accent", [s * head * 1.32, y - head * 2.08, -head * 0.1], [head * 0.12, head * 0.18, head * 0.11], { sides: 20 }); }
    if (p.bow !== false) k.at([head * 0.3, y + head * 1.0, head * 0.12], () => { for (const s of [-1, 1]) k.ball("accent2", [s * head * 0.27, 0, 0], [head * 0.27, head * 0.17, head * 0.09], { sides: 28,
      turn: [0, 0, s * 14] }); k.ball("accent2", [0, 0, head * 0.02], [head * 0.1, head * 0.1, head * 0.1], { sides: 20 }); }, { rz: -16 });
  },
  /** Поводок и ошейник на крючке. */
  leash(k, { w, d, h }, p) {
    const back = -d / 2;
    k.box("legs", [0, h * 0.9, back + 0.006], [w * 0.55, h * 0.1, 0.012], 0.004);
    k.pipe("metal", [[0, h * 0.94, back + 0.011], [0, h * 0.925, back + d * 0.6], [0, h * 0.965, back + d * 0.68]], 0.0042, 0.012, { sides: 16 });
    const z = back + d * 0.42;
    for (const [i, long] of [0.86, 0.74, 0.8].entries()) {
      const [half, low] = [w * (0.2 + i * 0.05), h * (0.93 - long)];
      k.tube("main", ringOf(half, (h * 0.935 - low) / 2, 80).map(([x, y]) => [x * (1 - 0.72 * Math.max(0, y / (h * 0.46))), (h * 0.935 + low) / 2 + y, z + (i - 1) * 0.011]), p.form === "rope" ? 0.0055 : 0.0072,
        { closed: true, sides: 14, flat: p.form === "rope" ? 1 : 0.28 });
    }
    k.curve("main", [[w * 0.19, h * 0.325, z], [w * 0.25, h * 0.27, z + 0.012], [w * 0.26, h * 0.12 + 0.052, z + 0.02]], 0.005, { sides: 14, flat: 0.5 });
    k.at([w * 0.26, h * 0.12, z + 0.02], () => { k.cyl("metal", [0, 0.03, 0], 0.0042, 0.018, { sides: 20 }); hoop(k, "metal", [0, 0.013, 0], 0.0085, 0.0155, 0.002); k.ball("metal", [0, 0.052, 0], [0.005, 0.004,
      0.005], { sides: 20 }); });
    if (p.collar !== false) k.at([-w * 0.05, h * 0.44, z + 0.032], () => {
      const r = w * 0.36;
      k.sheet("accent", [0, 0, 0], (u, v) => { const [a, b] = [v * TAU, u * TAU]; return [Math.cos(a) * (r + Math.cos(b) * 0.0024), Math.sin(b) * 0.011, Math.sin(a) * (r * 0.36 + Math.cos(b) * 0.0024)]; }, 12,
        72, [0.05, 0.4]);
      hoop(k, "metal", [0.02, 0, r * 0.36 + 0.0045], 0.01, 0.0135, 0.0018); hoop(k, "metal", [-0.02, -0.018, r * 0.36 + 0.004], 0.006, 0.006, 0.0013);
      if (p.tag !== false) k.cyl("metal", [-0.02, -0.037, r * 0.36 + 0.003], 0.0125, 0.0016, { ...Z, sides: 36 });
    }, { rx: 14 });
    if (p.bags) k.curve("accent", [[w * 0.225, h * 0.42, z], [w * 0.18, h * 0.42, z + 0.024], [w * 0.12, h * 0.3 + 0.058, z + 0.034]], 0.003, { sides: 12 });
    if (p.bags) k.at([w * 0.12, h * 0.3, z + 0.034], () => { k.cyl("accent", [0, 0, 0], 0.017, 0.06, { sides: 36, bevel: 0.006 }); k.box("print", [0, 0.012, 0.0165], [0.012, 0.036, 0.0014], 0.0004); });
  },
  notebook(k, { w, d, h }, p) {
    const spiral = p.form === "spiral";
    const t = h - 0.005;
    k.box("main", [0, 0, 0], [w, 0.0022, d], 0.0008); k.box("paper", [spiral ? 0.003 : 0.001, 0.0022, 0], [w - 0.008, t - 0.0022, d - 0.006], 0.0005);
    if (!spiral) k.cyl("main", [-w / 2 + 0.002, h * 0.47, -d / 2], h * 0.47, d, { ...Z, sides: 28, bevel: 0.0005 });
    k.moves({ kind: "turn", axis: "z", angle: 168 }, [-w / 2 + 0.001, t, 0], () => k.box("main", [w / 2 - 0.001, 0, 0], [w, 0.0024, d], 0.0009));
    if (spiral) for (let i = 0; i < Math.floor(d / 0.009); i++) hoop(k, "metal", [-w / 2 + 0.003, h * 0.5, -d / 2 + 0.008 + i * 0.009], h * 0.62, h * 0.62, 0.0008, { sides: 6 });
    if (p.band !== false && !spiral) k.box("accent", [w * 0.38, -0.0004, 0], [0.007, t + 0.0036, d + 0.0014], 0.0007);
    if (p.mark !== false) k.sheet("accent", [0, 0, 0], (u, v) => [w * 0.12 + (v - 0.5) * 0.006, h * 0.5 * (1 - u * 0.96), d / 2 - 0.003 + u * 0.035], 8, 1, [0.05, 0.006]);
    if (p.pen !== false) k.at([w / 2 + 0.014, 0.0048, 0.01], () => { k.lathe("accent", [0, 0, -0.07], [[0, 0], [0.0042, 0.002], [0.0044, 0.06], [0.0048, 0.062], [0.0048, 0.112], [0.0016, 0.134], [0.0005, 0.139],
      [0, 0.139]], { ...Z, sides: 32 }); k.box("metal", [0, 0.0042, -0.044], [0.0026, 0.0012, 0.042], 0.0005); });
  },
  /** Станок для бритья на подставке. */
  razor(k, { w, d, h }, p) {
    k.lathe("legs", [0, 0, 0], [[0, 0], [w * 0.4, 0], [w * 0.4, 0.007], [w * 0.36, 0.011], [0, 0.012]], { sides: 56 });
    k.cyl("metal", [0, 0.01, -d * 0.16], 0.004, h * 0.84, { sides: 24 }); k.ball("metal", [0, h * 0.875, -d * 0.16], [0.007, 0.007, 0.007], { sides: 28 });
    const arms = p.brush === false ? [-1] : [-1, 1];
    for (const s of arms) k.tube("metal", Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (1.62 - 1.3 * (i / 24)); const q = s < 0 ? 0.0085 : 0.0135; return [s * w * 0.24 + Math.cos(a) * q, h * 0.72,
      0.012 + Math.sin(a) * q]; }), 0.0022, { sides: 12 });
    k.tube("metal", [[-w * 0.24, h * 0.72, -0.0015], [0, h * 0.72, -d * 0.16], ...(arms[1] ? [[w * 0.24, h * 0.72, -0.0015]] : [])], 0.0026, { sides: 12 });
    k.at([-w * 0.24, 0, 0.012], () => {
      k.lathe("main", [0, h * 0.14, 0], [[0, 0], [0.005, 0], [0.0062, h * 0.08], [0.0052, h * 0.34], [0.0068, h * 0.5], [0.0068, h * 0.6], [0.0045, h * 0.66], [0, h * 0.67]], { sides: 36, smooth: 2 });
      if (p.form === "safety") { k.box("metal", [0, h * 0.8, 0], [0.042, 0.0045, 0.022], 0.002, { steps: 3 }); k.box("steel", [0, h * 0.8 + 0.0044, 0], [0.0435, 0.0006, 0.023], 0.0002); k.ball("metal", [0,
        h * 0.8 + 0.0046, 0], [0.0215, 0.006, 0.0115], { sides: 32, from: 0.5 }); }
      else k.at([0, h * 0.8, 0.004], () => { k.box("main", [0, 0, 0], [0.041, 0.024, 0.009], 0.003, { steps: 3 }); for (let i = 0; i < 5; i++) k.box("steel", [0, 0.004 + i * 0.0033, 0.0088], [0.035, 0.0013,
        0.0012], 0.0003); k.box("leaf", [0, 0.0208, 0.0085], [0.035, 0.0022, 0.0014], 0.0005); }, { rx: 18 });
    });
    if (p.brush !== false) k.at([w * 0.24, 0, 0.012], () => {
      k.lathe("main", [0, h * 0.62, 0], [[0, 0], [0.0095, 0], [0.012, h * 0.05], [0.008, h * 0.14], [0.0125, h * 0.26], [0.01, h * 0.31], [0, h * 0.31]], { sides: 40, smooth: 2 });
      k.lathe("grass", [0, h * 0.3, 0], [[0, 0], [0.012, 0.004], [0.0165, h * 0.1], [0.0125, h * 0.26], [0.0095, h * 0.325], [0, h * 0.325]], { sides: 48, smooth: 2 });
    });
    if (p.bowl) k.at([w * 0.85, 0, 0.01], () => { k.lathe("legs", [0, 0, 0], [[0, 0], [0.026, 0], [0.046, 0.026], [0.047, 0.042], [0.0445, 0.042], [0.0435, 0.027], [0.024, 0.004], [0, 0.004]], {
      sides: 56 }); k.ball("ceramic", [0, 0.028, 0], [0.041, 0.017, 0.041], { sides: 40, from: 0.5 }); });
  },
  /** Рояль: крыло, клавиатура справа налево как у настоящего, под крышкой рама и струны. */
  grandpiano(k, { w, d, h }, p) {
    const [low, body] = [h * 0.6, h * 0.29];
    const keys = PIANO_KEYS;
    const top = low + body;
    const wing = (inset) => pianoWing(w, d, inset);
    const outer = wing(0);
    const inner = wing(0.035);
    k.slab("main", [0, low, 0], outer, body * 0.34, { r: 0.004 });
    // Обечайка: стенка между внешним и внутренним контуром.
    const wall = (list, sign) => k.sheet("main", [0, 0, 0], (u, v) => { const n = list.length; const at = v * n; const i = Math.min(n - 1, Math.floor(at)); const [a, b] = [list[i % n],
      list[(i + 1) % n]]; const t = at - i; return [a[0] + (b[0] - a[0]) * t, sign > 0 ? low + body * (0.3 + 0.7 * u) : top - body * 0.7 * u, a[1] + (b[1] - a[1]) * t]; }, 2, list.length, [body, 5]);
    wall(outer, 1); wall(inner, -1);
    k.sheet("main", [0, 0, 0], (u, v) => { const n = outer.length; const i = Math.min(n, Math.round(v * n)) % n; return [outer[i][0] + (inner[i][0] - outer[i][0]) * u, top,
      outer[i][1] + (inner[i][1] - outer[i][1]) * u]; }, 1, outer.length, [0.04, 5]);
    k.inside(() => {
      k.slab("lid", [0, low + body * 0.33, 0], wing(0.037), 0.004, { r: 0.001 });
      k.tube("gilt", wing(0.075).map(([x, z]) => [x, low + body * 0.62, z]), 0.014, { closed: true, sides: 10 });
      const reach = (x) => { let z = d / 2; for (let i = 1; i < inner.length; i++) { const [a, b] = [inner[i - 1], inner[i]]; if (Math.min(a[0], b[0]) <= x && x <= Math.max(a[0], b[0]) &&
        Math.abs(a[0] - b[0]) > 1e-6) z = Math.min(z, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])); } return z; };
      for (let i = 0; i < 74; i++) { const x = -w / 2 + 0.09 + ((w - 0.18) * i) / 73; k.tube(i < 20 ? "copper" : "steel", [[x, low + body * 0.62 + 0.0135, d / 2 - keys - 0.034], [x, low + body * 0.62 + 0.0135,
        reach(x) + 0.04]],
        i < 20 ? 0.0011 : 0.0006, { sides: 5 }); }
      for (const q of [-0.3, -0.05, 0.22]) k.box("gilt", [w * q, low + body * 0.62 + 0.0145, (reach(w * q) + d / 2 - keys) / 2], [0.02, 0.014, d / 2 - keys - reach(w * q) - 0.07], 0.004);
    });
    // Клавиатурный стол, щёчки, клавиши.
    k.box("main", [0, low, d / 2 - keys / 2 - 0.01], [w, 0.05, keys + 0.03], 0.005);
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.032), low + 0.04, d / 2 - keys / 2], [0.064, body * 0.42, keys], 0.012, { steps: 4 });
    const n = 52;
    const kw = (w - 0.14) / n;
    k.box("dark", [0, low + 0.048, d / 2 - keys / 2], [w - 0.13, 0.008, keys * 0.9], 0.001);
    for (let i = 0; i < n; i++) k.box("ivory", [-w / 2 + 0.07 + kw * (i + 0.5), low + 0.054, d / 2 - 0.092], [kw - 0.0008, 0.018, 0.15], 0.001, { steps: 1 });
    for (let i = 0; i < n - 1; i++) if (![2, 6].includes((i + 5) % 7)) k.box("black", [-w / 2 + 0.07 + kw * (i + 1), low + 0.066, d / 2 - 0.117], [kw * 0.55, 0.018, 0.098], 0.0016, { steps: 2 });
    k.box("main", [0, low + 0.05, d / 2 - keys - 0.004], [w - 0.03, body - 0.05, 0.026], 0.004);
    // Крыло держит подпорка справа.
    const prop = d * 0.3 - keys + 0.01;
    k.moves({ kind: "turn", axis: "z", angle: 34 }, [-w / 2, top, 0], () => {
      k.slab("main", [w / 2, 0.001, 0], outer, 0.018, { r: 0.004 });
      if (p.lid) k.box("accent", [w * 0.45, 0.0186, -d * 0.16], [0.32, 0.006, d * 0.42], 0.002);
    });
    
    k.inside(() => k.tube("main", [[w / 2 - 0.018, top - 0.006, prop], [w * 0.32, top + w * 0.82 * Math.tan((34 * Math.PI) / 180), prop]], 0.009, { sides: 16 }));
    if (p.notes !== false) k.at([0, top - 0.002, d / 2 - keys + 0.004], () => { k.box("main", [0, 0, 0], [0.62, 0.2, 0.01], 0.004); for (const s of [-1, 1]) { k.box("paper", [s * 0.106, 0.012, 0.008], [0.21,
      0.25, 0.0015], 0.0003); for (let i = 0; i < 6; i++) for (let q = 0; q < 5; q++) k.box("ink", [s * 0.106, 0.04 + i * 0.034 + q * 0.004, 0.0096], [0.17, 0.0005, 0.0002], 0); } }, { rx: -14 });
    for (const [x, z] of [[-w * 0.4, d * 0.2], [w * 0.4, d * 0.2], [-w * 0.24, -d * 0.34]]) k.at([x, 0, z], () => {
      p.legs === "round" ? k.lathe("main", [0, 0.055, 0], [[0, 0], [0.028, 0], [0.034, 0.05], [0.026, 0.09], [0.052, low * 0.62], [0.042, low * 0.72], [0.066, low * 0.82], [0.066, low - 0.05], [0, low - 0.05]],
        { sides: 48, smooth: 2 })
        : k.lathe("main", [0, 0.055, 0], [[0, 0], [0.042, 0], [0.074, low - 0.054], [0, low - 0.054]], { sides: 4, turn: [0, 45, 0] });
      k.cyl("metal", [-0.011, 0.028, 0], 0.028, 0.022, { ...X, sides: 36, bevel: 0.003 }); k.box("metal", [0, 0.038, 0], [0.034, 0.024, 0.03], 0.004);
    });
    k.at([0, 0, d * 0.27], () => { for (const s of [-1, 1]) k.box("main", [s * 0.055, 0.1, 0], [0.022, low - 0.09, 0.022], 0.004); k.box("main", [0, 0.07, 0], [0.24, 0.05, 0.06], 0.008); for (const q of [-1, 0,
      1]) k.box("metal", [q * 0.065, 0.078, 0.07], [0.022, 0.007, 0.1], 0.003); });
    if (p.stool !== false) k.at([0, 0, d / 2 + 0.34], () => { k.cushion("accent", [0, 0.46, 0], [0.6, 0.065, 0.35], { r: 0.024, puff: [0.003, 0.008, 0.003], piping: true }); k.box("main", [0, 0.42, 0], [0.59,
      0.045, 0.34], 0.004); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("main", [x * 0.26, 0, z * 0.135], [0.042, 0.425, 0.042], 0.004); });
  },
};
/** Круглый бортик под стакан на столике. */
function hoopFlat(k, slot, at, r) {
  rim(k, slot, at, r, r, 0.0032);
}
export function daily(k, o, p) {
  (KINDS[p.kind] ?? KINDS.potty)(k, o, p);
}
