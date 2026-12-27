/** Роботы-пылесосы со станциями и устройства умного дома. */
import { plate } from "../plate.js";
import { bin, run } from "./carcass.js";

const TAU = Math.PI * 2;
/** Контур робота: круглый, «D»-образный или скруглённый квадрат. */
const outline = (form, r, inset = 0) => Array.from({ length: 96 }, (_, i) => {
  const a = (i / 96) * TAU;
  const q = r - inset;
  if (form === "square") return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.42 * q, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.42 * q];
  if (form === "d" && Math.sin(a) > 0) return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.3 * q, Math.abs(Math.sin(a)) ** 0.3 * q * 0.94];
  return [Math.cos(a) * q, Math.sin(a) * q];
});
/** Сам робот. tower — башня лидара, mop — моющие диски или валик. */
function body(k, r, h, { form = "round", tower = true, mop, eye }) {
  const top = tower ? h - 0.018 : h;
  k.slab("main", [0, 0.012, 0], outline(form, r), top - 0.024, { r: 0.012, steps: 5 });
  k.slab("dark", [0, 0.022, 0], outline(form, r + 0.0015), 0.024, { r: 0.004 });
  // Крышка: под ней пылесборник, бак для воды и щётка.
  k.moves({ kind: "turn", axis: "x", angle: -75 }, [0, top - 0.012, -r * 0.9], () => {
    // В крышке вырез под башню лидара: башня стоит на корпусе и остаётся на месте.
    const hole = tower ? [Array.from({ length: 48 }, (_, i) => [Math.cos((i / 48) * TAU) * r * 0.29, -r * 0.22 + Math.sin((i / 48) * TAU) * r * 0.29])] : [];
    k.add("main", plate(outline(form, r, 0.006), hole, 0.012, 0.004), [0, 0, r * 0.9]);
    for (const x of [-0.022, 0.022]) k.cyl("screen", [x, 0.0115, r * 1.25], 0.008, 0.0012, { sides: 24 });
  });
  k.inside(() => {
    k.box("dark", [0, top - 0.0135, r * 0.1], [r * 1.2, 0.002, r * 1.1], 0.001);
    k.box("clearware", [0, top - 0.013, r * 0.35], [r * 0.9, 0.006, r * 0.5], 0.003);
    k.box("pipeblue", [0, top - 0.013, -r * 0.25], [r * 0.9, 0.005, r * 0.4], 0.003);
  });
  if (tower) {
    k.cyl("dark", [0, top - 0.016, -r * 0.22], r * 0.27, 0.034, { bevel: 0.003, sides: 56 });
    k.moves(run({ kind: "spin", axis: "y", speed: 12 }), [0, top + 0.004, -r * 0.22], () => k.box("glowred", [0, 0, r * 0.26], [0.012, 0.004, 0.004], 0.001));
  }
  if (eye) k.box("blackglass", [0, 0.045, r * (form === "d" ? 0.94 : 1) - 0.002], [0.07, 0.018, 0.006], 0.003);
  for (const s of [-1, 1]) k.box("dark", [s * r * 0.62, 0, 0], [0.02, 0.05, 0.065], 0.009, { steps: 3 });
  k.cyl("dark", [0, 0.012, r * 0.1], 0.018, r * 1.0, { turn: [0, 0, 90], sides: 20 });
  k.moves(run({ kind: "spin", axis: "y", speed: 15 }), [r * 0.66, 0.006, r * 0.62], () => {
    for (let i = 0; i < 3; i++) k.at([0, 0, 0], () => k.box("grass", [0, 0, 0.035], [0.006, 0.002, 0.07], 0.0005), { ry: i * 120 });
  });
  if (mop === "disc") for (const s of [-1, 1]) k.moves(run({ kind: "spin", axis: "y", speed: 6 * s }), [s * r * 0.44, 0.001, -r * 0.55], () => k.lathe("pipeblue", [0, 0, 0], [[0, 0], [r * 0.38, 0], [r * 0.38,
    0.012], [r * 0.2, 0.014]], { sides: 6 }));
  if (mop === "roller") k.cyl("pipeblue", [r * 0.75, 0.024, -r * 0.62], 0.024, r * 1.5, { turn: [0, 0, 90], sides: 28 });
}
const contacts = (k, y, z) => [-0.03, 0.03].forEach((x) => k.box("metal", [x, y, z], [0.018, 0.012, 0.004], 0.001));
const STATIONS = {
  charge(k, w, z) {
    k.box("main", [0, 0, z], [w * 0.62, 0.1, 0.05], 0.012, { steps: 4 });
    contacts(k, 0.03, z + 0.026);
  },
  empty(k, w, z, h) {
    k.box("main", [0, 0, z], [w * 0.68, h, 0.17], 0.03, { steps: 6 });
    k.moves({ kind: "turn", axis: "x", angle: -80 }, [0, h - 0.002, z - 0.08], () => k.box("main", [0, 0, 0.08], [w * 0.66, 0.014, 0.16], 0.006));
    k.cyl("main", [-w * 0.2, h - 0.014, z - 0.076], 0.012, w * 0.4, { turn: [0, 0, -90] });
    k.inside(() => k.box("paper", [0, h * 0.3, z], [w * 0.4, h * 0.7 - 0.004, 0.1], 0.02, { steps: 4 }));
    contacts(k, 0.03, z + 0.086);
  },
  wash(k, w, z, h) {
    const deep = 0.4;
    const mid = z + deep / 2 - 0.09;
    for (const s of [-1, 1]) k.box("main", [s * (w * 0.6), 0, mid], [0.02, h, deep], 0.008, { steps: 3 });
    k.box("main", [0, 0, mid - deep / 2 + 0.01], [w * 1.2, h, 0.02], 0.004);
    k.box("main", [0, 0, mid], [w * 1.2, 0.02, deep], 0.004);
    k.box("main", [0, 0.16, mid], [w * 1.2, 0.02, deep], 0.004);
    k.box("main", [0, h * 0.52, mid + deep / 2 - 0.012], [w * 1.2, h * 0.06, 0.022], 0.004);
    k.box("dark", [0, 0.18, mid + deep / 2 - 0.02], [w * 1.16, h * 0.52 - 0.18, 0.02], 0.004);
    k.moves({ kind: "turn", axis: "x", angle: -82 }, [0, h - 0.004, mid - deep / 2 + 0.01], () => k.box("main", [0, 0, deep / 2 - 0.01], [w * 1.22, 0.018, deep], 0.008, { steps: 4 }));
    // Баки чистой и грязной воды.
    for (const [s, slot] of [[-1, "water"], [1, "smoke"]]) k.moves({ kind: "slide", shift: [0, h * 0.42, 0], inside: true }, [s * w * 0.3, h * 0.55, mid], () => {
      bin(k, "clearware", [0, 0, 0], [w * 0.54, h * 0.42, deep * 0.8]);
      k.box(slot, [0, 0.006, 0], [w * 0.52, h * 0.26, deep * 0.76], 0.002);
      k.box("main", [0, h * 0.4, 0], [w * 0.54, h * 0.025, 0.05], 0.002);
      k.pipe("main", [[-0.05, h * 0.41, 0], [-0.05, h * 0.43, 0], [0.05, h * 0.43, 0], [0.05, h * 0.41, 0]], 0.006, 0.01);
    });
    k.box("screen", [0, h * 0.545, mid + deep / 2], [0.05, 0.008, 0.002], 0.0005);
    contacts(k, 0.05, mid - deep / 2 + 0.024);
  },
};
/** Робот у станции: начало координат — середина общего пятна. */
export function robotvac(k, o, p) {
  const { w, d, h } = o;
  const station = p.station ?? "charge";
  const tall = station === "charge" ? h : Math.min(p.body ?? 0.1, h);
  const r = Math.min(p.r ?? 0.175, w / 2);
  const back = -d / 2 + { none: 0, charge: 0.03, empty: 0.09, wash: 0.1 }[station];
  if (station !== "none") STATIONS[station](k, r * 2, back, h);
  k.at([0, station === "wash" ? 0.02 : 0, station === "wash" ? d / 2 - r : d / 2 - r - 0.002], () => body(k, r, station === "charge" ? Math.min(0.1, tall) : tall, p));
}

const face = (k, w, h, d, r = 0.01) => k.box("main", [0, 0, 0], [w, h, d], r, { steps: 4 });
const DEVICES = {
  windowbot(k, { w, h, d }) {
    face(k, w, h, d * 0.7, 0.02);
    for (const s of [-1, 1]) k.moves(run({ kind: "spin", axis: "z", speed: 8 * s }), [s * w * 0.24, h / 2, -d * 0.36], () => k.cyl("pipeblue", [0, 0, 0], w * 0.22, 0.012, { turn: [90, 0, 0], sides: 6 }));
    k.pipe("dark", [[-w * 0.2, h * 0.7, d * 0.3], [-w * 0.2, h * 0.7, d * 0.55], [w * 0.2, h * 0.7, d * 0.55], [w * 0.2, h * 0.7, d * 0.3]], 0.009, 0.02);
    k.cyl("screen", [0, h * 0.3, d * 0.35], 0.01, 0.002, { turn: [90, 0, 0] });
  },
  camera(k, { w, h, d }) {
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.4, 0], [w * 0.4, 0.008], [0.014, 0.014], [0.012, h * 0.35], [0, h * 0.35]], { sides: 40 });
    k.moves(run({ kind: "turn", axis: "y", angle: 60 }), [0, h * 0.66, 0], () => {
      k.ball("main", [0, 0, 0], [w * 0.48, h * 0.34, d * 0.48]);
      k.cyl("blackglass", [0, 0, d * 0.38], w * 0.3, d * 0.1, { turn: [90, 0, 0], sides: 40 });
      k.cyl("screen", [0, 0, d * 0.482], w * 0.06, 0.001, { turn: [90, 0, 0] });
    });
  },
  panel(k, { w, h, d }) {
    k.box("main", [0, 0, -d * 0.2], [w, h, d * 0.6], 0.006);
    k.box("blackglass", [0, 0.006, d * 0.12], [w - 0.012, h - 0.012, 0.004], 0.003);
    for (let i = 0; i < 6; i++) k.box(["uisky", "uiamber", "uiteal", "glowblue", "ui", "uisky"][i], [((i % 3) - 1) * w * 0.28, h * (i < 3 ? 0.18 : 0.52), d * 0.12 + 0.0024], [w * 0.22, h * 0.26, 0.0005], 0.0002);
  },
  thermostat(k, { w, d }) {
    k.cyl("main", [0, w / 2, -d / 2], w / 2, d * 0.69, { turn: [90, 0, 0], sides: 72, bevel: 0.004 });
    k.moves(run({ kind: "turn", axis: "z", angle: -70 }), [0, w / 2, d * 0.2], () => k.lathe("metal", [0, 0, 0], [[w * 0.4, 0], [w * 0.5, 0], [w * 0.5, d * 0.28], [w * 0.42, d * 0.3], [w * 0.4, d * 0.02]], {
      turn: [90, 0, 0], sides: 72 }));
    k.cyl("screen", [0, w / 2, d * 0.23], w * 0.36, 0.002, { turn: [90, 0, 0], sides: 56 });
  },
  sensor(k, { w, h, d }) {
    face(k, w, h, d, Math.min(w, h, d) * 0.3);
    k.cyl("screen", [0, h * 0.7, d / 2], 0.002, 0.0006, { turn: [90, 0, 0] });
  },
  smoke(k, { w, h }) {
    k.lathe("main", [0, h, 0], [[0, 0], [w / 2, 0], [w / 2, -h * 0.4], [w * 0.4, -h * 0.75], [w * 0.2, -h], [0, -h]], { sides: 56 });
    for (let i = 0; i < 16; i++) k.at([0, h * 0.38, 0], () => k.box("dark", [0, 0, w * 0.42], [0.012, 0.004, 0.02], 0.001), { ry: i * 22.5 });
    k.cyl("glowred", [w * 0.2, h * 0.08, 0], 0.003, 0.002);
  },
  hub(k, { w, h, d }) {
    face(k, w, h, d, Math.min(w, d) * 0.3);
    k.cyl("screen", [0, h, 0], 0.008, 0.0008);
  },
  bell(k, { w, h, d }) {
    face(k, w, h, d, 0.008);
    k.cyl("blackglass", [0, h * 0.78, d / 2], w * 0.26, 0.004, { turn: [90, 0, 0] });
    k.lathe("glowblue", [0, h * 0.28, d / 2], [[w * 0.26, 0], [w * 0.31, 0], [w * 0.31, 0.003]], { turn: [90, 0, 0], sides: 40 });
    k.cyl("metal", [0, h * 0.28, d / 2], w * 0.25, 0.003, { turn: [90, 0, 0] });
  },
  lock(k, { w, h, d }) {
    face(k, w, h, d * 0.5, 0.01);
    for (let i = 0; i < 12; i++) k.cyl("screen", [((i % 3) - 1) * w * 0.26, h * (0.85 - Math.floor(i / 3) * 0.1), d * 0.25], 0.005, 0.0008, { turn: [90, 0, 0] });
    k.moves({ kind: "turn", axis: "z", angle: -40 }, [0, h * 0.24, d * 0.28], () => {
      k.cyl("metal", [0, 0, -d * 0.05], 0.009, d * 0.3, { turn: [90, 0, 0], sides: 24 });
      k.box("metal", [w * 0.7, -0.01, d * 0.2], [w * 2, 0.02, 0.014], 0.006);
    });
  },
  station(k, { w, h, d }) {
    face(k, w, h, d, 0.02);
    k.box("blackglass", [0, h * 0.18, d / 2 - 0.001], [w * 0.86, h * 0.68, 0.004], 0.003);
    k.box("screen", [0, h * 0.36, d / 2 + 0.0014], [w * 0.6, h * 0.36, 0.0006], 0);
  },
  tablet(k, { w, h, d }) {
    k.at([0, 0, 0], () => {
      k.box("metal", [0, 0, 0], [w, h, 0.007], 0.003);
      k.box("tv", [0, 0.006, 0.0036], [w - 0.012, h - 0.012, 0.0006], 0);
    }, { rx: -18 });
    k.box("main", [0, 0, -d * 0.25], [w * 0.5, 0.012, d * 0.7], 0.004);
  },
  charger(k, { w, h }) {
    k.cyl("main", [0, 0, 0], w / 2, h, { bevel: 0.002, sides: 56 });
    k.cyl("screen", [0, h, w * 0.4], 0.003, 0.0004);
  },
  nas(k, { w, h, d }) {
    k.box("main", [0, 0.006, -0.004], [w, h - 0.006, d - 0.008], 0.006);
    const n = Math.max(2, Math.round(w / 0.045));
    for (let i = 0; i < n; i++) k.moves({ kind: "slide", shift: [0, 0, 0.12], group: `bay${i}` }, [-w * 0.4 + (w * 0.8 * (i + 0.5)) / n, h * 0.12, d / 2 - 0.004], () => {
      k.box("dark", [0, 0, 0.002], [(w * 0.8) / n - 0.004, h * 0.6, 0.006], 0.002);
      k.box("steel", [0, 0.01, -0.07], [(w * 0.8) / n - 0.012, h * 0.5, 0.13], 0.002);
      k.box("glowblue", [0, h * 0.54, 0.0055], [0.006, 0.004, 0.001], 0);
    });
  },
  consolebox(k, { w, h, d }) {
    face(k, w, h, d, 0.012);
    k.box("glowblue", [0, h * 0.96, d * 0.49], [w * 0.5, 0.003, 0.003], 0.0005);
    k.box("dark", [0, h * 0.4, d / 2], [w * 0.6, 0.004, 0.002], 0.0005);
    for (const s of [-1, 1]) k.at([s * w * 0.3, 0, d * 0.5 + 0.07], () => k.box("dark", [0, 0, 0], [0.1, 0.035, 0.06], 0.017, { steps: 5 }));
  },
};
export const gizmo = (k, o, p) => DEVICES[p.what](k, o, p);

/** Пылесосы: вертикальный на станции, классический с шлангом, моющий, паровая швабра. */
const VACS = {
  stick(k, { w, h, d }, { dock }) {
    const tube = h * 0.62;
    k.box("dark", [0, 0, d * 0.28], [w, 0.045, 0.12], 0.018, { steps: 5 });
    k.box("glow", [0, 0.012, d * 0.28 + 0.061], [w * 0.8, 0.006, 0.002], 0.0005);
    k.cyl("metal", [0, 0.04, d * 0.2], 0.016, tube, {});
    k.cyl("main", [0, tube - 0.02, d * 0.2 - 0.02], 0.05, h * 0.2, { bevel: 0.012, sides: 40 });
    k.moves({ kind: "slide", shift: [0, 0.1, 0] }, [0, tube + h * 0.18, d * 0.2 - 0.02], () => k.lathe("clearware", [0, 0, 0], [[0, 0], [0.056, 0], [0.056, h * 0.1], [0.04, h * 0.12], [0, h * 0.12]], { sides: 40 }));
    k.pipe("dark", [[0, tube + h * 0.1, d * 0.2 - 0.05], [0, tube + h * 0.06, -d * 0.2], [0, tube + h * 0.28, -d * 0.2], [0, tube + h * 0.3, d * 0.2 - 0.06]], 0.014, 0.03);
    if (!dock) return;
    k.box("plate", [0, 0, 0], [w * 1.1, 0.014, d], 0.006, { steps: 3 });
    k.box("plate", [0, 0, -d * 0.4], [0.1, h * 0.84, 0.03], 0.008);
  },
  canister(k, { w, h, d }) {
    k.box("main", [0, 0.03, -d * 0.12], [w * 0.8, h * 0.62, d * 0.6], 0.07, { steps: 8 });
    for (const s of [-1, 1]) k.cyl("dark", [s * w * 0.4 - 0.015, 0.09, -d * 0.26], 0.09, 0.03, { turn: [0, 0, -90], sides: 40 });
    k.moves({ kind: "turn", axis: "x", angle: -70 }, [0, h * 0.62, -d * 0.36], () => k.box("dark", [0, 0, d * 0.24], [w * 0.6, 0.036, d * 0.44], 0.01));
    k.inside(() => k.cushion("paper", [0, h * 0.4, -d * 0.12], [w * 0.5, h * 0.22 + 0.03, d * 0.36], { r: 0.04, puff: [0.01, 0.02, 0.02] }));
    k.curve("dark", [[0, h * 0.4, d * 0.16], [w * 0.3, h * 0.7, d * 0.4], [w * 0.5, h * 0.95, d * 0.1], [w * 0.46, h * 0.98, -d * 0.2]], 0.019, { steps: 14 });
    k.tube("metal", [[w * 0.46, h * 0.98, -d * 0.2], [w * 0.4, 0.04, d * 0.36]], 0.017);
    k.box("dark", [w * 0.4, 0, d * 0.4], [0.27, 0.035, 0.09], 0.012);
  },
  washer(k, { w, h, d }) {
    k.box("main", [0, 0, d * 0.2], [w, 0.09, d * 0.5], 0.03, { steps: 6 });
    k.cyl("pipeblue", [w * 0.42, 0.04, d * 0.4], 0.036, w * 0.84, { turn: [0, 0, 90], sides: 32 });
    k.box("main", [0, 0.07, 0], [w * 0.6, h * 0.5, d * 0.36], 0.04, { steps: 6 });
    k.moves({ kind: "slide", shift: [0, 0.06, 0.16] }, [0, h * 0.2, d * 0.2], () => k.box("clearware", [0, 0, 0], [w * 0.46, h * 0.24, 0.08], 0.02, { steps: 4 }));
    k.tube("metal", [[0, h * 0.5, 0], [0, h * 0.92, -d * 0.1]], 0.015);
    k.box("dark", [0, h * 0.9, -d * 0.1], [0.04, h * 0.1, 0.1], 0.016, { steps: 4 });
    k.box("screen", [0, h * 0.572, 0.02], [w * 0.36, 0.002, 0.06], 0);
  },
  mop(k, { w, h, d }) {
    k.box("dark", [0, 0.01, 0], [w, 0.024, d * 0.6], 0.01);
    k.box("accent2", [0, 0, 0], [w * 1.02, 0.012, d * 0.64], 0.004);
    k.tube("main", [[0, 0.03, 0], [0, h * 0.98, -d * 0.3]], 0.0125);
    k.tube("dark", [[0, h * 0.8, -d * 0.243], [0, h, -d * 0.306]], 0.016);
  },
  bucket(k, { w, h, d }) {
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.36, 0], [w * 0.47, h * 0.94], [w * 0.5, h], [w * 0.46, h], [w * 0.35, 0.008], [0, 0.008]], { sides: 56, sz: d / w });
    k.cyl("water", [0, h * 0.4, 0], w * 0.39, 0.002, { sides: 48 });
    k.moves({ kind: "turn", axis: "x", angle: 70 }, [0, h * 0.93, 0], () => k.curve("metal", [[-w * 0.49, 0, 0], [-w * 0.36, h * 0.42, 0], [0, h * 0.6, 0], [w * 0.36, h * 0.42, 0], [w * 0.49, 0, 0]], 0.0035));
  },
  broom(k, { w, h, d }) {
    k.box("main", [0, 0.07, 0], [w, 0.035, d * 0.5], 0.01);
    for (let i = 0; i < 26; i++) for (const z of [-1, 0, 1]) k.box("grass", [-w * 0.47 + (w * 0.94 * i) / 25, 0, z * d * 0.14], [0.006, 0.075, 0.01], 0.001);
    k.tube("legs", [[0, 0.1, 0], [0, h, -d * 0.2]], 0.012);
    k.box("dark", [w * 0.1, 0, d * 0.4], [w * 0.8, 0.012, 0.2], 0.004);
  },
};
export const cleaner = (k, o, p) => VACS[p.what](k, o, p);
