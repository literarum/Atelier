/** Роботы-пылесосы со станциями и устройства умного дома. */
import { plate } from "../plate.js";
import { ellipse, roundedRect } from "../geometry.js";
import { bin, knob, run } from "./carcass.js";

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
  const { w, d } = o;
  const station = p.station ?? "charge";
  // Станции с баками выше самого робота, какой бы размер ни был у зарядной.
  const h = Math.max(o.h, { empty: 0.34, wash: 0.42 }[station] ?? 0);
  const tall = station === "charge" ? h : Math.min(p.body ?? 0.1, h);
  const r = Math.min(p.r ?? 0.175, w / 2);
  const back = -d / 2 + { none: 0, charge: 0.03, empty: 0.09, wash: 0.1 }[station];
  if (station !== "none") STATIONS[station](k, r * 2, back, h);
  k.at([0, station === "wash" ? 0.02 : 0, station === "wash" ? d / 2 - r : d / 2 - r - 0.002], () => body(k, r, station === "charge" ? Math.min(0.1, tall) : tall, p));
}

const face = (k, w, h, d, r = 0.01) => k.box("main", [0, 0, 0], [w, h, d], r, { steps: 4 });
const DEVICES = {
  windowbot(k, { w, h, d }, p) {
    face(k, w, h, d * 0.7, 0.02);
    for (const s of [-1, 1]) k.moves(run({ kind: "spin", axis: "z", speed: 8 * s }), [s * w * 0.24, h / 2, -d * 0.36], () => k.cyl("pipeblue", [0, 0, 0], w * 0.22, 0.012, { turn: [90, 0, 0], sides: 6 }));
    k.pipe("dark", [[-w * 0.2, h * 0.7, d * 0.3], [-w * 0.2, h * 0.7, d * 0.55], [w * 0.2, h * 0.7, d * 0.55], [w * 0.2, h * 0.7, d * 0.3]], 0.009, 0.02);
    k.cyl("screen", [0, h * 0.3, d * 0.35], 0.01, 0.002, { turn: [90, 0, 0] });
    k.box("clearware", [0, h * 0.42, d * 0.32], [w * 0.4, h * 0.14, d * 0.12], 0.008);
    if (p.rope !== false) k.curve("rope", [[w * 0.3, h * 0.9, d * 0.2], [w * 0.42, h * 1.3, 0], [w * 0.36, h * 1.9, -d * 0.3]], 0.003);
    if (p.cord !== false) k.curve("cord", [[-w * 0.3, h * 0.9, d * 0.2], [-w * 0.5, h * 0.4, d * 0.3], [-w * 0.45, -h * 0.5, 0]], 0.0028);
  },
  camera(k, { w, h, d }, p) {
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.4, 0], [w * 0.4, 0.008], [0.014, 0.014], [0.012, h * 0.35], [0, h * 0.35]], { sides: 40 });
    if (p.cord !== false) k.curve("cord", [[0, 0.006, -w * 0.38], [0.02, 0.003, -w * 0.8], [w, 0.003, -w]], 0.002, { sides: 7 });
    if (p.antenna) for (const s of [-1, 1]) k.tube("dark", [[s * w * 0.3, h * 0.62, -d * 0.3], [s * w * 0.42, h * 1.2, -d * 0.36]], 0.004);
    k.moves(run({ kind: "turn", axis: "y", angle: 60 }), [0, h * 0.66, 0], () => {
      k.ball("main", [0, 0, 0], [w * 0.48, h * 0.34, d * 0.48]);
      k.cyl("blackglass", [0, 0, d * 0.38], w * 0.3, d * 0.1, { turn: [90, 0, 0], sides: 40 });
      k.lathe("glass", [0, 0, d * 0.48], [[w * 0.15, 0], [w * 0.12, 0.004], [0, 0.007]], { turn: [90, 0, 0], sides: 32 }); k.cyl("dark", [0, 0, d * 0.481], w * 0.09, 0.001, { turn: [90, 0, 0] });
      for (let i = 0; i < 8; i++) k.cyl("glowred", [Math.cos(i * 0.785) * w * 0.23, Math.sin(i * 0.785) * w * 0.23, d * 0.48], 0.0022, 0.001, { turn: [90, 0, 0], sides: 10 });
    });
  },
  panel(k, { w, h, d }, p) {
    k.box("main", [0, 0, -d * 0.2], [w, h, d * 0.6], 0.006);
    k.box("blackglass", [0, 0.006, d * 0.12], [w - 0.012, h - 0.012, 0.004], 0.003);
    const z = d * 0.12 + 0.0024;
    const [sw, sh] = [w - 0.02, h - 0.02];
    const view = p.view ?? "tiles";
    if (view === "door") {
      // Видеодомофон: картинка с площадки и кнопки ответа.
      k.box("uitext", [-sw * 0.12, 0.012 + sh * 0.02, z], [sw * 0.72, sh * 0.94, 0.0004], 0); k.box("ui", [-sw * 0.12, 0.012 + sh * 0.02, z + 0.0004], [sw * 0.72, sh * 0.3, 0.0003], 0);
      k.box("cardboard", [-sw * 0.3, 0.012 + sh * 0.2, z + 0.0005], [sw * 0.16, sh * 0.62, 0.0003], 0); k.ball("ink", [-sw * 0.05, sh * 0.62, z + 0.0006], [sw * 0.05, sh * 0.1, 0.0004], {
        sides: 24 }); k.cushion("ink", [-sw * 0.05, sh * 0.12, z + 0.0006], [sw * 0.18, sh * 0.38, 0.0008], { r: 0.0003, puff: [0, 0, 0] });
      for (const [i, slot] of ["uiteal", "glowred", "uisky"].entries()) k.cyl(slot, [sw * 0.38, h * (0.74 - i * 0.24), z], Math.min(sw * 0.05, sh * 0.08), 0.0006, { turn: [90, 0, 0], sides: 28 });
      return;
    }
    // Умный дом: время, строка состояния, плитки со значками-точками и подписями.
    k.box("screen", [-sw * 0.28, h - sh * 0.24, z - 0.0004], [sw * 0.34, sh * 0.16, 0.0008], 0); k.box("uitext", [sw * 0.3, h - sh * 0.17, z], [sw * 0.24, sh * 0.02, 0.0004], 0);
    const [cols, rows] = view === "list" ? [1, 4] : [3, 2];
    for (let i = 0; i < cols * rows; i++) {
      const [tw, th] = [(sw * 0.94) / cols - sw * 0.02, (sh * 0.64) / rows - sh * 0.03];
      const [x, y] = [-sw * 0.47 + ((i % cols) + 0.5) * ((sw * 0.94) / cols), h * 0.04 + sh * 0.02 + (rows - 1 - Math.floor(i / cols)) * ((sh * 0.64) / rows)];
      k.box(["ui", "uiteal", "ui", "ui", "uiamber", "ui"][i % 6], [x, y, z], [tw, th, 0.0004], 0);
      k.cyl(i % 3 === 1 ? "uitext" : "uisky", [x - tw * 0.36, y + th * 0.7, z + 0.0004], Math.min(tw, th) * 0.11, 0.0003, { turn: [90, 0, 0], sides: 18 });
      k.box("uitext", [x - tw * 0.12, y + th * 0.3, z + 0.0004], [tw * 0.6, th * 0.07, 0.0003], 0); k.box("uisky", [x - tw * 0.2, y + th * 0.14, z + 0.0004], [tw * 0.44, th * 0.05, 0.0003], 0);
    }
  },
  thermostat(k, { w, d }, p) {
    k.cyl("main", [0, w / 2, -d / 2], w / 2, d * 0.69, { turn: [90, 0, 0], sides: 72, bevel: 0.004 });
    k.moves(run({ kind: "turn", axis: "z", angle: -70 }), [0, w / 2, d * 0.2], () => k.lathe("metal", [0, 0, 0], [[w * 0.4, 0], [w * 0.5, 0], [w * 0.5, d * 0.28], [w * 0.42, d * 0.3], [w * 0.4, d * 0.02]], {
      turn: [90, 0, 0], sides: 72 }));
    k.cyl("screen", [0, w / 2, d * 0.23], w * 0.36, 0.002, { turn: [90, 0, 0], sides: 56 });
    if (p.scale !== false) for (let i = 0; i < 27; i++) k.at([0, w / 2, d * 0.23 + 0.0021], () => k.box(i < 16 ? "uiamber" : "ui", [0, w * 0.285, 0], [0.0012, w * 0.045, 0.0004], 0), { rz: 130 - i * 10 });
    if (p.plate) k.box("main", [0, w * -0.12, -d / 2], [w * 1.24, w * 1.24, d * 0.16], 0.004, { steps: 3 });
  },
  sensor(k, { w, h, d }, p) {
    face(k, w, h, d, Math.min(w, h, d) * 0.3);
    k.cyl("glowblue", [0, h * 0.86, d / 2 - 0.0004], 0.0016, 0.0008, { turn: [90, 0, 0] });
    if (p.lens ?? (w > 0.035 && d > 0.03)) { k.ball("opal", [0, h * 0.46, d * 0.44], [w * 0.32, h * 0.26, d * 0.16], { sides: 32 }); for (let i = -3; i <= 3; i++) k.tube("print", Array.from({ length: 13 }, (_,
      q) => { const a = (q / 12 - 0.5) * 2.6; const c = Math.cos(i * 0.3); return [Math.sin(i * 0.3) * w * 0.32, h * 0.46 + Math.sin(a) * h * 0.26 * c, d * 0.44 + Math.cos(a) * d * 0.162 * c]; }), 0.0003, {
        sides: 4 }); }
    else k.box("dark", [0, h * 0.5, d / 2], [w * 0.5, 0.001, 0.0006], 0);
    if (p.magnet ?? h / w > 2) k.box("main", [w * 0.5 + w * 0.36, h * 0.2, -d * 0.1], [w * 0.5, h * 0.6, d * 0.7], Math.min(w, d) * 0.18, { steps: 3 });
  },
  smoke(k, { w, h }, p) {
    k.lathe("main", [0, h, 0], [[0, -h], [w * 0.2, -h], [w * 0.4, -h * 0.75], [w / 2, -h * 0.4], [w / 2, 0], [0, 0]], { sides: 56 });
    for (let i = 0; i < 16; i++) k.at([0, h * 0.38, 0], () => k.box("dark", [0, 0, w * 0.452], [0.012, 0.004, 0.02], 0.001), { ry: i * 22.5 });
    k.cyl("glowred", [w * 0.2, h * 0.08, 0], 0.003, 0.002);
    k.cyl("print", [0, -0.0012, 0], w * 0.09, 0.002, { sides: 32 });
    if (p.sockle !== false) k.cyl("main", [0, h - 0.001, 0], w * 0.44, 0.006, { sides: 56 });
  },
  hub(k, { w, h, d }, p) {
    face(k, w, h, d, Math.min(w, d) * 0.3);
    k.tube("glowblue", ellipse(Math.min(w, d) * 0.16, Math.min(w, d) * 0.16, 40).map(([a, b]) => [a, h - 0.0002, b]), 0.0008, { closed: true, sides: 6 }); k.cyl("print", [0, h - 0.0006, 0], Math.min(w,
      d) * 0.06, 0.0008, { sides: 24 });
    for (let i = 0; i < 3; i++) k.box("black", [(i - 1) * w * 0.2, h * 0.3, -d / 2], [i ? w * 0.1 : w * 0.13, h * 0.24, 0.0012], 0.0003);
    if (p.antennas) for (let i = 0; i < p.antennas; i++) k.at([(i - (p.antennas - 1) / 2) * (w * 0.7) / Math.max(1, p.antennas - 1), h * 0.4, -d / 2 - 0.004], () => { k.cyl("dark", [0, 0, 0], 0.006, 0.02, {
      sides: 18 }); k.box("dark", [0, 0.016, 0], [0.014, 0.15, 0.006], 0.0025); }, { rz: (i - (p.antennas - 1) / 2) * -9 });
    if (p.cord ?? true) k.curve("cord", [[w * 0.3, h * 0.3, -d / 2], [w * 0.34, 0.003, -d * 0.8], [w * 0.8, 0.003, -d]], 0.002, { sides: 7 });
  },
  bell(k, { w, h, d }, p) {
    face(k, w, h, d, 0.008);
    k.cyl("blackglass", [0, h * 0.78, d / 2], w * 0.26, 0.004, { turn: [90, 0, 0] });
    k.lathe("glowblue", [0, h * 0.28, d / 2], [[w * 0.26, 0], [w * 0.31, 0], [w * 0.31, 0.003]], { turn: [90, 0, 0], sides: 40 });
    k.cyl("metal", [0, h * 0.28, d / 2], w * 0.25, 0.003, { turn: [90, 0, 0] });
    k.lathe("glass", [0, h * 0.78, d / 2 + 0.004], [[w * 0.14, 0], [w * 0.1, 0.004], [0, 0.006]], { turn: [90, 0, 0], sides: 28 });
    for (let i = 0; i < 15; i++) k.cyl("black", [((i % 5) - 2) * w * 0.07, h * (0.5 + Math.floor(i / 5) * 0.03), d / 2 - 0.0003], 0.0011, 0.0006, { turn: [90, 0, 0], sides: 8 });
    if (p.shade) k.sheet("dark", [0, h * 0.3, d / 2 - 0.004], (u, v) => { const a = Math.PI * v; return [Math.cos(a) * w * 0.54, h * 0.5 + Math.sin(a) * h * 0.24, u * d * 0.9]; }, 3, 24, [0.1, 0.1]);
    if (p.name) { k.box("paper", [0, h * 0.02, d / 2 - 0.0002], [w * 0.7, h * 0.08, 0.0006], 0); k.box("ink", [0, h * 0.05, d / 2 + 0.0003], [w * 0.5, h * 0.018, 0.0003], 0); }
  },
  lock(k, { w, h, d }, p) {
    face(k, w, h, d * 0.5, 0.01);
    k.box("blackglass", [0, h * 0.44, d * 0.25 - 0.0004], [w * 0.86, h * 0.52, 0.001], 0.0003);
    if (p.keypad !== false) for (let i = 0; i < 12; i++) { const [x, y] = [((i % 3) - 1) * w * 0.26, h * (0.88 - Math.floor(i / 3) * 0.1)]; k.tube("glowblue", ellipse(w * 0.095, w * 0.095, 24).map(([a,
      b]) => [x + a, y + b, d * 0.25 + 0.0008]), 0.0003, { closed: true, sides: 4 }); k.box("uitext", [x, y - w * 0.04, d * 0.25 + 0.0007], [w * 0.018, w * 0.08, 0.0003], 0); }
    if (p.finger !== false) { k.cyl("dark", [0, h * 0.48, d * 0.25], w * 0.14, 0.0016, { turn: [90, 0, 0], sides: 36 }); k.tube("glowblue", ellipse(w * 0.15, w * 0.15, 36).map(([a, b]) => [a, h * 0.48 + b,
      d * 0.2512]), 0.0006, { closed: true, sides: 5 }); }
    if (p.cylinder) { k.cyl("metal", [0, h * 0.07, d * 0.25], 0.0085, 0.004, { turn: [90, 0, 0], sides: 32 }); k.box("black", [0, h * 0.07 - 0.004, d * 0.25 + 0.0041], [0.0016, 0.008, 0.0004], 0); }
    k.moves({ kind: "turn", axis: "z", angle: -40 }, [0, h * 0.24, d * 0.28], () => {
      k.cyl("metal", [0, 0, -d * 0.05], 0.009, d * 0.3, { turn: [90, 0, 0], sides: 24 });
      k.box("metal", [w * 0.7, -0.01, d * 0.2], [w * 2, 0.02, 0.014], 0.006);
    });
  },
  station(k, { w, h, d }, p) {
    face(k, w, h, d, Math.min(0.02, h * 0.16));
    k.slab("blackglass", [0, h * 0.52, d / 2 - 0.001], roundedRect(w * 0.88, h * 0.72, h * 0.08), 0.0024, { turn: [90, 0, 0], r: 0.0004 });
    k.box("screen", [w * -0.1, h * 0.44, d / 2 + 0.0014], [w * 0.6, h * 0.34, 0.0006], 0);
    // Солнце, капля и столбики истории — по картинке видно, что это погода.
    k.cyl("uiamber", [w * 0.31, h * 0.68, d / 2 + 0.0016], w * 0.055, 0.0004, { turn: [90, 0, 0], sides: 24 }); for (let i = 0; i < 8; i++) k.at([w * 0.31, h * 0.68, d / 2 + 0.0016], () => k.box("uiamber", [0,
      w * 0.07, 0], [w * 0.01, w * 0.022, 0.0004], 0), { rz: i * 45 });
    for (let i = 0; i < 9; i++) k.box(i === 8 ? "uisky" : "ui", [(-0.36 + i * 0.09) * w, h * 0.24, d / 2 + 0.0015], [w * 0.05, h * (0.05 + 0.08 * Math.abs(Math.sin(i * 0.9))), 0.0004], 0);
    if (p.stand) k.box("metal", [0, 0, -d * 0.7], [w * 0.4, h * 0.7, 0.003], 0.001, { turn: [22, 0, 0] });
  },
  tablet(k, { w, h, d }, p) {
    k.at([0, 0, 0], () => {
      k.box("metal", [0, 0, 0], [w, h, 0.007], 0.003);
      k.box("tv", [0, 0.006, 0.0036], [w - 0.012, h - 0.012, 0.0006], 0);
      k.moves(run({ kind: "show" }), [0, 0.012, 0.0043], () => { k.box("ui", [0, 0, 0], [w - 0.024, h - 0.024, 0.0003], 0); for (let i = 0; i < 12; i++) k.box(["uisky", "uiteal", "uiamber", "uitext"][i % 4],
        [((i % 4) - 1.5) * w * 0.2, h * (0.62 - Math.floor(i / 4) * 0.22), 0.0003], [w * 0.1, w * 0.1, 0.0003], 0); });
      k.cyl("glass", [0, h - 0.0032, 0.0041], 0.0014, 0.0004, { turn: [90, 0, 0], sides: 12 });
      if (p.pen) k.cyl("paper", [w / 2 + 0.005, h * 0.1, 0], 0.0044, h * 0.76, { sides: 20 });
      if (p.cover) k.box("accent", [0, 0, -0.0052], [w + 0.006, h + 0.004, 0.003], 0.001);
    }, { rx: -18 });
    if (p.keys) { k.box("dark", [0, 0, d * 0.5 + 0.03], [w, 0.006, 0.12], 0.002); for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) k.box("print", [(i - 5.5) * w * 0.078, 0.0058,
      d * 0.5 - 0.016 + j * 0.02], [w * 0.066, 0.0016, 0.016], 0.0005); }
    k.box("main", [0, 0, -d * 0.25], [w * 0.5, 0.012, d * 0.7], 0.004);
  },
  charger(k, { w, h }, p) {
    k.cyl("main", [0, 0, 0], w / 2, h, { bevel: 0.002, sides: 56 });
    k.cyl("glowblue", [0, h - 0.0002, w * 0.4], 0.002, 0.0006, { sides: 14 }); k.tube("rubber", ellipse(w * 0.3, w * 0.3, 48).map(([a, b]) => [a, h, b]), 0.0011, { closed: true, sides: 6 });
    if (p.cord !== false) k.curve("cord", [[0, h * 0.4, -w / 2], [0.01, 0.0025, -w * 0.8], [w * 0.9, 0.0025, -w]], 0.0018, { sides: 7 });
    if (p.phone) k.at([0, h + 0.0012, 0], () => { k.box("dark", [0, 0, 0], [0.072, 0.008, 0.15], 0.0036, { steps: 4 }); k.box("tv", [0, 0.0079, 0], [0.066, 0.0004, 0.144], 0); k.box("screen", [0, 0.0083, -0.03],
      [0.04, 0.0004, 0.016], 0); });
  },
  nas(k, { w, h, d }, p) {
    k.box("main", [0, 0.006, -0.004], [w, h - 0.006, d - 0.008], 0.006);
    const n = p.n ?? Math.max(2, Math.round(w / 0.045));
    k.cyl("glowblue", [w * 0.42, h * 0.86, d / 2 - 0.0085], 0.004, 0.001, { turn: [90, 0, 0], sides: 20 }); for (let i = 0; i < 14; i++) k.box("dark", [0, h * 0.2 + i * h * 0.045, -d / 2 - 0.0002], [w * 0.7,
      h * 0.02, 0.001], 0);
    for (let i = 0; i < n; i++) k.moves({ kind: "slide", shift: [0, 0, 0.12], group: `bay${i}` }, [-w * 0.4 + (w * 0.8 * (i + 0.5)) / n, h * 0.12, d / 2 - 0.004], () => {
      k.box("dark", [0, 0, 0.002], [(w * 0.8) / n - 0.004, h * 0.6, 0.006], 0.002);
      k.box("steel", [0, 0.01, -0.07], [(w * 0.8) / n - 0.012, h * 0.5, 0.13], 0.002);
      k.box("glowblue", [0, h * 0.54, 0.0055], [0.006, 0.004, 0.001], 0);
    });
  },
  consolebox(k, { w, h, d }, p) {
    if (p.upright) {
      // Стоит на торце, на круглой подставке.
      k.cyl("dark", [0, 0, 0], h * 1.1, 0.012, { sides: 48 }); k.at([0, 0.01 + w / 2, 0], () => { k.box("main", [0, -h / 2, 0], [w, h, d], 0.012, { steps: 4 }); k.box("glowblue", [0, h * 0.4, d * 0.49],
        [w * 0.5, 0.003, 0.003], 0.0005); k.box("dark", [0, -h * 0.06, d / 2], [w * 0.6, 0.004, 0.002], 0.0005); }, { rz: 90 });
    } else face(k, w, h, d, 0.012);
    for (let i = 0; i < 22; i++) if (!p.upright) k.box("dark", [(i - 10.5) * w * 0.036, h * 0.75, -d / 2 + 0.0002], [w * 0.016, h * 0.18, 0.001], 0);
    if (!p.upright) { k.box("glowblue", [0, h * 0.96, d * 0.49], [w * 0.5, 0.003, 0.003], 0.0005); k.box("dark", [0, h * 0.4, d / 2], [w * 0.6, 0.004, 0.002], 0.0005); k.cyl("steel", [w * 0.38, h * 0.4, d / 2],
      0.004, 0.0014, { turn: [90, 0, 0], sides: 20 }); for (let i = 0; i < 2; i++) k.box("black", [-w * (0.36 + i * 0.05), h * 0.36, d / 2], [0.012, 0.005, 0.001], 0); }
    const pads = p.pads ?? 2;
    // Геймпад: корпус, два рога, стики, крестовина и четыре кнопки.
    for (let i = 0; i < pads; i++) k.at([(i - (pads - 1) / 2) * Math.max(0.17, w * 0.6), 0, d * 0.5 + 0.08], () => {
      k.box("main", [0, 0.012, 0], [0.1, 0.03, 0.052], 0.013, { steps: 5 });
      for (const s of [-1, 1]) {
        k.at([s * 0.052, 0.024, 0.02], () => k.ball("main", [0, 0, 0], [0.021, 0.019, 0.044], { sides: 26 }), { ry: s * 22, rx: 14 });
        k.cyl("dark", [s * 0.024, 0.041, 0.014], 0.0055, 0.006, { sides: 20 }); k.lathe("dark", [s * 0.024, 0.047, 0.014], [[0.005, 0], [0.0085, 0.003], [0.0075, 0.0045], [0, 0.0035]], { sides: 28 });
        k.box("dark", [s * 0.04, 0.026, -0.027], [0.032, 0.012, 0.012], 0.005, { steps: 3 });
      }
      for (const [a, b] of [[0.016, 0.0052], [0.0052, 0.016]]) k.box("dark", [-0.045, 0.0415, -0.006], [a, 0.0026, b], 0.0008);
      for (const [q, slot] of ["pipeblue", "pipered", "leaf", "uiamber"].entries()) k.cyl(slot, [0.045 + Math.cos(q * 1.571) * 0.0085, 0.0415, -0.006 + Math.sin(q * 1.571) * 0.0085], 0.0034, 0.0022, { sides: 18 });
      k.box("blackglass", [0, 0.0418, -0.008], [0.034, 0.0008, 0.02], 0.0003);
    }, { ry: (i - (pads - 1) / 2) * -16 });
  },
};
export const gizmo = (k, o, p) => DEVICES[p.what](k, o, p);

/** Пылесосы: вертикальный на станции, классический с шлангом, моющий, паровая швабра. */
const VACS = {
  stick(k, { w, h, d }, { dock, tools, laser, screen }) {
    if (laser !== false) k.moves(run({ kind: "show" }), [0, 0.004, d * 0.28 + 0.07], () => k.box("leaf", [0, 0, 0.06], [w * 0.9, 0.0008, 0.12], 0));
    // Держатель насадок — планка на стене; стойка при этом не обязательна.
    if (tools && !dock) k.box("dark", [0, h * 0.46, -d / 2 + 0.006], [0.24, 0.03, 0.012], 0.003);
    if (tools) for (const s of [-1, 1]) { k.box("dark", [s * 0.078, h * 0.46, -d * 0.36], [0.08, 0.02, 0.06], 0.006); if (s > 0) k.box("dark", [s * 0.09, h * 0.3, -d * 0.34], [0.05, h * 0.18, 0.028], 0.01, {
      steps: 4 }); else { k.cyl("dark", [s * 0.09, h * 0.34, -d * 0.34], 0.018, h * 0.13, { sides: 24 }); k.cyl("grass", [s * 0.09, h * 0.31, -d * 0.34], 0.022, 0.05, { sides: 24 }); } }
    k.cyl("dark", [0, h * 0.62 + h * 0.18 - 0.02, d * 0.2 - 0.075], 0.026, 0.06, { turn: [90, 0, 0], sides: 32 });
    if (screen !== false) k.cyl("screen", [0, h * 0.62 + h * 0.225, d * 0.2 - 0.088], 0.022, 0.003, { sides: 36 });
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
  canister(k, { w, h, d }, p) {
    for (let i = 0; i < 6; i++) k.box("black", [0, h * 0.24 + i * 0.012, d * 0.181], [w * 0.34, 0.005, 0.002], 0.001);
    knob(k, "metal", [0, h * 0.655, -d * 0.02], 0.02); if (p.cord) k.curve("cord", [[0, 0.1, -d * 0.42], [0.05, 0.004, -d * 0.6], [w * 0.8, 0.004, -d * 0.7], [w * 1.1, 0.004, -d * 0.4]], 0.0032);
    k.box("main", [0, 0.03, -d * 0.12], [w * 0.8, h * 0.62, d * 0.6], 0.07, { steps: 8 });
    for (const s of [-1, 1]) k.cyl("dark", [s * w * 0.4 - 0.015, 0.09, -d * 0.26], 0.09, 0.03, { turn: [0, 0, -90], sides: 40 });
    k.moves({ kind: "turn", axis: "x", angle: -70 }, [0, h * 0.62, -d * 0.36], () => k.box("dark", [0, 0, d * 0.24], [w * 0.6, 0.036, d * 0.44], 0.01));
    k.inside(() => k.cushion("paper", [0, h * 0.4, -d * 0.12], [w * 0.5, h * 0.22 + 0.03, d * 0.36], { r: 0.04, puff: [0.01, 0.02, 0.02] }));
    k.curve("dark", [[0, h * 0.4, d * 0.16], [w * 0.3, h * 0.7, d * 0.4], [w * 0.5, h * 0.95, d * 0.1], [w * 0.46, h * 0.98, -d * 0.2]], 0.019, { steps: 14 });
    k.tube("metal", [[w * 0.46, h * 0.98, -d * 0.2], [w * 0.4, 0.04, d * 0.36]], 0.017);
    k.box("dark", [w * 0.4, 0, d * 0.4], [0.27, 0.035, 0.09], 0.012);
  },
  washer(k, { w, h, d }, p) {
    if (p.dock) { k.box("plate", [0, 0, d * 0.16], [w * 1.16, 0.03, d * 0.86], 0.01, { steps: 3 }); k.box("plate", [0, 0, -d * 0.24], [w * 0.7, 0.2, 0.05], 0.012); }
    k.box("clearware", [0, 0.05, d * 0.42], [w * 0.8, 0.05, 0.06], 0.014, { steps: 3 }); for (const s of [-1, 1]) k.cyl("rubber", [s * w * 0.4 - 0.008, 0.03, d * 0.02], 0.03, 0.016, { turn: [0, 0, -90], sides: 28 });
    k.box("main", [0, 0, d * 0.2], [w, 0.09, d * 0.5], 0.03, { steps: 6 });
    k.cyl("pipeblue", [w * 0.42, 0.04, d * 0.4], 0.036, w * 0.84, { turn: [0, 0, 90], sides: 32 });
    k.box("main", [0, 0.07, 0], [w * 0.6, h * 0.5, d * 0.36], 0.04, { steps: 6 });
    k.moves({ kind: "slide", shift: [0, 0.06, 0.16] }, [0, h * 0.2, d * 0.2], () => k.box("clearware", [0, 0, 0], [w * 0.46, h * 0.24, 0.08], 0.02, { steps: 4 }));
    k.tube("metal", [[0, h * 0.5, 0], [0, h * 0.92, -d * 0.1]], 0.015);
    k.box("dark", [0, h * 0.9, -d * 0.1], [0.04, h * 0.1, 0.1], 0.016, { steps: 4 });
    k.box("screen", [0, h * 0.572, 0.02], [w * 0.36, 0.002, 0.06], 0);
  },
  mop(k, { w, h, d }, p) {
    if (p.head === "string") { for (let i = 0; i < 40; i++) { const a = i * 2.4; const q = 0.03 + 0.1 * Math.sqrt(i / 40); k.curve("accent2", [[0, 0.09, 0], [Math.cos(a) * q * 0.6, 0.05, Math.sin(a) * q * 0.6],
      [Math.cos(a) * q * 1.2, 0.004, Math.sin(a) * q * 1.2]], 0.0036, { sides: 6 }); } k.lathe("dark", [0, 0.07, 0], [[0.04, 0], [0.034, 0.03], [0.014, 0.05]], { sides: 28 }); k.tube("main", [[0, 0.1, 0], [0,
        h * 0.98, -d * 0.3]], 0.0125); k.tube("dark", [[0, h * 0.8, -d * 0.243], [0, h, -d * 0.306]], 0.016); return; }
    if (p.spray) { k.lathe("clearware", [0, h * 0.3, -d * 0.06], [[0, 0], [0.034, 0], [0.034, 0.14], [0.014, 0.17]], { sides: 28 }); k.box("dark", [0, h * 0.78, -d * 0.2], [0.02, 0.05, 0.03], 0.005); }
    k.box("dark", [0, 0.01, 0], [w, 0.024, d * 0.6], 0.01);
    k.box("accent2", [0, 0, 0], [w * 1.02, 0.012, d * 0.64], 0.004);
    k.tube("main", [[0, 0.03, 0], [0, h * 0.98, -d * 0.3]], 0.0125);
    k.tube("dark", [[0, h * 0.8, -d * 0.243], [0, h, -d * 0.306]], 0.016);
  },
  bucket(k, { w, h, d }, p) {
    if (p.wringer) { k.box("dark", [w * 0.445, h * 0.965, 0], [w * 0.07, 0.008, w * 0.2], 0.002); k.lathe("dark", [w * 0.22, h * 0.72, 0], [[w * 0.12, 0], [w * 0.2, h * 0.26], [w * 0.22, h * 0.26], [w * 0.135,
      -0.006]], { sides: 36 }); for (let i = 0; i < 12; i++) k.at([w * 0.22,
      h * 0.8, 0], () => k.box("black", [0, 0, w * 0.168], [0.012, h * 0.1, 0.004], 0.001), { ry: i * 30 }); }
    if (p.cloth) k.sheet("accent2", [0, 0, d * 0.47], (u, v) => [(v - 0.5) * w * 0.4, h * 1.01 - (u < 0.2 ? 0 : (u - 0.2) * h * 0.6), (u - 0.2) * (u < 0.2 ? 0.12 : 0.02) + 0.005 * Math.sin(v * 12)], 14, 14, [0.3, 0.2]);
    for (let i = 1; i < 5; i++) k.box("print", [0, h * i * 0.18, w * (0.36 + i * 0.02) * (d / w) * 1.002], [0.02, 0.0015, 0.0012], 0);
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.36, 0], [w * 0.47, h * 0.94], [w * 0.5, h], [w * 0.46, h], [w * 0.35, 0.008], [0, 0.008]], { sides: 56, sz: d / w });
    if (p.water !== false) k.cyl("water", [0, h * 0.4, 0], w * 0.39, 0.002, { sides: 48 });
    k.moves({ kind: "turn", axis: "x", angle: 70 }, [0, h * 0.93, 0], () => k.curve("metal", [[-w * 0.49, 0, 0], [-w * 0.36, h * 0.42, 0], [0, h * 0.6, 0], [w * 0.36, h * 0.42, 0], [w * 0.49, 0, 0]], 0.0035));
  },
  broom(k, { w, h, d }, p) {
    if (p.pan === false) k.box("main", [0, 0.066, 0], [w * 0.9, 0.01, d * 0.4], 0.003); else { for (const s of [-1, 1]) k.box("dark", [w * 0.1 + s * w * 0.4, 0, d * 0.4], [0.004, 0.05, 0.2],
      0.0015); k.box("dark", [w * 0.1, 0, d * 0.4 - 0.1], [w * 0.8, 0.06, 0.004], 0.0015); k.box("dark", [w * 0.1, 0.03, d * 0.4 - 0.16], [0.03, 0.02, 0.13], 0.008); k.box("rubber", [w * 0.1, 0.0005,
        d * 0.4 + 0.1], [w * 0.8, 0.004, 0.01], 0.001); }
    k.box("main", [0, 0.07, 0], [w, 0.035, d * 0.5], 0.01);
    for (let i = 0; i < 26; i++) for (const z of [-1, 0, 1]) k.box("grass", [-w * 0.47 + (w * 0.94 * i) / 25, 0, z * d * 0.14], [0.006, 0.075, 0.01], 0.001);
    k.tube("legs", [[0, 0.1, 0], [0, h, -d * 0.2]], 0.012);
    if (p.pan !== false) k.box("dark", [w * 0.1, 0, d * 0.4], [w * 0.8, 0.006, 0.2], 0.002);
  },
};
export const cleaner = (k, o, p) => VACS[p.what](k, o, p);
