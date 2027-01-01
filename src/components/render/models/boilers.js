/** Котлы, колонки и водонагреватели. Стена — со стороны −z. */
import { ellipse, roundedRect } from "../geometry.js";
import { run } from "./carcass.js";

const DISPLAY = "screen";
/** Гофра подводки, кран с рычагом и гайка: слот трубы, место, длина вниз. */
function stub(k, slot, [x, y, z], long, r = 0.0085) {
  k.cyl("metal", [x, y - 0.012, z], r * 1.9, 0.014, { sides: 6, bevel: 0.001 });
  k.tube("steel", [[x, y - 0.012, z], [x, y - long, z]], r, { sides: 14 });
  k.at([x, y - long * 0.55, z], () => {
    k.cyl("metal", [0, -0.018, 0], r * 1.7, 0.036, { sides: 22 });
    k.cyl("metal", [0, 0, r * 1.5], 0.0055, 0.008, { turn: [90, 0, 0], sides: 14 });
    k.box(slot, [0, -0.026, r * 1.5 + 0.007], [0.01, 0.05, 0.0035], 0.0015);
  });
}
/** Ручка с риской и шкалой. */
function dial(k, [x, y, z], r, angle = 40) {
  k.tube("print", ellipse(r * 1.35, r * 1.35, 40).slice(4, 37).map(([a, b]) => [x + b, y - a, z + 0.0006]), 0.0007, { sides: 5 });
  k.at([x, y, z], () => {
    k.lathe("plate", [0, 0, 0], [[0, 0], [r, 0], [r * 0.94, 0.012], [r * 0.8, 0.015], [0, 0.015]], { turn: [90, 0, 0], sides: 40 });
    k.box("dark", [0, r * 0.25, 0.0148], [0.0022, r * 0.6, 0.0012], 0);
  }, { rz: -angle });
}
/** Панель управления: control — screen (дисплей с кнопками), dials (ручки), touch (стекло), none. */
function controls(k, kind, w, y, z) {
  if (kind === "none") return;
  if (kind === "touch") {
    k.box("blackglass", [0, y - 0.03, z], [w * 0.62, 0.06, 0.003], 0.001);
    k.box(DISPLAY, [0, y - 0.013, z + 0.0026], [0.05, 0.024, 0.0009], 0.0003);
    for (const s of [-1, 1]) k.cyl("uitext", [s * w * 0.21, y, z + 0.003], 0.004, 0.0006, { turn: [90, 0, 0], sides: 20 });
    return;
  }
  const deep = kind === "screen";
  k.box("print", [0, y - 0.034, z - 0.001], [w * 0.86, 0.068, 0.003], 0.001);
  if (deep) {
    k.box(DISPLAY, [0, y - 0.017, z + 0.0015], [0.076, 0.036, 0.0014], 0.0005);
    for (const s of [-1, 1]) for (const i of [0, 1]) k.cyl("plate", [s * (w * 0.2 + i * 0.03), y, z + 0.002], 0.0085, 0.0035, { turn: [90, 0, 0], sides: 26 });
  } else {
    for (const s of [-1, 1]) dial(k, [s * w * 0.22, y, z + 0.002], 0.019, s * 50);
    // Манометр: шкала с зелёной зоной и стрелкой.
    k.lathe("metal", [0, y, z + 0.002], [[0.019, 0], [0.021, 0.002], [0.019, 0.004]], { turn: [90, 0, 0], sides: 40 });
    k.cyl("plate", [0, y, z + 0.0025], 0.019, 0.0008, { turn: [90, 0, 0], sides: 40 });
    k.tube("leaf", ellipse(0.0145, 0.0145, 40).slice(12, 22).map(([a, b]) => [a, y + b, z + 0.0036]), 0.0009, { sides: 5 });
    k.at([0, y, z + 0.0038], () => k.box("dark", [0, 0, 0], [0.0011, 0.014, 0.0006], 0), { rz: 24 });
  }
  k.cyl("glowblue", [w * 0.36, y - 0.022, z + 0.002], 0.0022, 0.001, { turn: [90, 0, 0], sides: 12 });
}
/** Дымоход: up — труба вверх, coax — коаксиальный в стену, left/right — вбок, none. */
function flue(k, kind, y, h, z, r = 0.05) {
  if (!kind || kind === "none") return;
  if (kind === "up") {
    k.cyl("pipe", [0, y, z], r + 0.006, 0.03, { sides: 40 });
    k.cyl("pipe", [0, y + 0.03, z], r, h - 0.03, { sides: 40 });
    return k.tube("print", ellipse(r + 0.001, r + 0.001, 40).map(([a, b]) => [a, y + h * 0.6, z + b]), 0.0022, { closed: true, sides: 6 });
  }
  const to = kind === "coax" ? [0, y + 0.085, z - 0.22] : [(kind === "left" ? -1 : 1) * 0.34, y + 0.085, z];
  k.cyl("pipe", [0, y, z], r + 0.008, 0.022, { sides: 40 });
  k.pipe("pipe", [[0, y + 0.01, z], [0, y + 0.085, z], to], r, 0.055, { sides: 32 });
  return k.pipe("print", [[0, y + 0.02, z], [0, y + 0.03, z]], r + 0.003, 0.01, { sides: 32 });
}
/** Смотровое окно камеры сгорания с пламенем. */
function sight(k, x, y, z, r = 0.022) {
  k.lathe("metal", [x, y, z], [[r, 0], [r + 0.004, 0.001], [r + 0.004, 0.004], [r, 0.005]], { turn: [90, 0, 0], sides: 40 });
  k.cyl("blackglass", [x, y, z - 0.0005], r, 0.002, { turn: [90, 0, 0], sides: 40 });
  for (let i = -2; i <= 2; i++) k.lathe("flame", [x + i * r * 0.32, y - r * 0.5, z + 0.0016], [[0, 0], [0.0022, 0.002], [0.0015, 0.007], [0, 0.012 - Math.abs(i) * 0.002]], { sides: 10, sz: 0.3 });
}
/** Рёбра теплообменника и горелка под съёмной крышкой. */
function innards(k, w, h, d) {
  k.inside(() => {
    k.box("dark", [0, h * 0.24, d / 2 - 0.02], [w * 0.88, h * 0.7, 0.004], 0.001);
    k.box("metal", [0, h * 0.62, d / 2 - 0.016], [w * 0.7, h * 0.13, 0.02], 0.003);
    for (let i = 0; i < 30; i++) k.box("steel", [-w * 0.34 + (w * 0.68 * i) / 29, h * 0.63, d / 2 - 0.004], [0.0014, h * 0.11, 0.006], 0);
    k.box("steel", [0, h * 0.42, d / 2 - 0.016], [w * 0.62, 0.03, 0.02], 0.003);
    for (let i = 0; i < 14; i++) k.box("dark", [-w * 0.28 + (w * 0.56 * i) / 13, h * 0.42 + 0.028, d / 2 - 0.012], [0.004, 0.003, 0.016], 0);
    k.cyl("pipered", [-w * 0.28, h * 0.27, d / 2 - 0.018], 0.03, 0.08, { sides: 30, bevel: 0.006 });
    k.pipe("metal", [[w * 0.3, h * 0.26, d / 2 - 0.01], [w * 0.3, h * 0.6, d / 2 - 0.01], [w * 0.2, h * 0.68, d / 2 - 0.01]], 0.0075, 0.03);
    k.pipe("metal", [[-w * 0.12, h * 0.26, d / 2 - 0.01], [-w * 0.12, h * 0.38, d / 2 - 0.01], [0.05, h * 0.42, d / 2 - 0.01]], 0.0065, 0.02);
  });
}

const BODY = { flat: 0.008, soft: 0.028 };
const KINDS = {
  /** Настенный газовый: двухконтурный или конденсационный, крышка снимается. */
  wallgas(k, { w, d, h }, p) {
    const r = BODY[p.front] ?? 0.014;
    k.box("plate", [0, 0, -0.012], [w - 0.004, h, d - 0.026], 0.004);
    innards(k, w, h, d);
    k.moves({ kind: "slide", shift: [0, 0.03, 0.24] }, [0, 0, 0], () => {
      if (p.front === "glass") k.box("blackglass", [0, h * 0.2, d / 2 - 0.012], [w, h * 0.8, 0.024], 0.004);
      else k.box("main", [0, h * 0.2, d / 2 - 0.016], [w, h * 0.8, 0.03], r, { steps: 5 });
      if (p.front === "ribs") for (let i = 0; i < 9; i++) k.box("main", [-w * 0.4 + i * w * 0.1, h * 0.27, d / 2 - 0.002], [w * 0.05, h * 0.68, 0.007], 0.003, { steps: 3 });
      if (p.window !== false && p.front !== "glass") sight(k, 0, h * 0.36, d / 2 - 0.0005);
    });
    k.box("main", [0, 0, d / 2 - 0.016], [w, h * 0.195, 0.03], r, { steps: 5 });
    controls(k, p.control ?? "screen", w, h * 0.1, d / 2 - 0.0005);
    ["pipered", "pipered", "uiamber", "pipeblue", "pipeblue"].forEach((slot, i) => stub(k, slot === "uiamber" ? "accent" : slot, [-w * 0.34 + i * w * 0.17, 0, -d * 0.12], p.pipes === false ? 0.02 : 0.16));
    flue(k, p.flue ?? "coax", h, 0.4, -d * 0.1);
  },
  /** Напольный газовый: чугунный теплообменник, дверца горелки. */
  floorgas(k, { w, d, h }, p) {
    k.legs(w, d, () => k.cyl("dark", [0, 0, 0], 0.018, 0.03, { sides: 20 }), 0.05);
    k.box("main", [0, 0.03, -0.012], [w, h - 0.03, d - 0.024], BODY[p.front] ?? 0.014, { steps: 5 });
    k.inside(() => {
      k.box("dark", [0, 0.08, d / 2 - 0.022], [w * 0.8, h * 0.42, 0.003], 0.001);
      for (let i = 0; i < 6; i++) k.tube("steel", [[-w * 0.32, 0.12 + i * 0.012, d / 2 - 0.018 + (i % 2) * 0.004], [w * 0.32, 0.12 + i * 0.012, d / 2 - 0.018 + (i % 2) * 0.004]], 0.004, { sides: 10 });
      k.cyl("metal", [w * 0.24, h * 0.3, d / 2 - 0.026], 0.03, 0.05, { turn: [90, 0, 0], sides: 24 });
    });
    for (const y of [0.1, 0.5]) {
      k.cyl("steel", [-w / 2 + 0.01, 0.06 + h * y, d / 2 - 0.0195], 0.005, 0.045, { sides: 16 });
      k.box("steel", [-w / 2 + 0.03, 0.065 + h * y, d / 2 - 0.027], [0.05, 0.035, 0.014], 0.001);
    }
    k.moves({ kind: "turn", axis: "y", angle: -110 }, [-w / 2 + 0.01, 0.06, d / 2 - 0.0175], () => {
      k.box("main", [w / 2 - 0.01, 0, 0.004], [w - 0.02, h * 0.55, 0.02], 0.006, { steps: 4 });
      for (let i = 0; i < 7 && 0.05 + i * 0.014 < h * 0.55; i++) k.box("dark", [w / 2 - 0.01, 0.03 + i * 0.014, 0.0145], [w * 0.6, 0.005, 0.001], 0);
      k.box("metal", [w - 0.05, h * 0.3, 0.02], [0.014, 0.08, 0.012], 0.004);
    });
    controls(k, p.control ?? "dials", w, h * 0.82, d / 2 - 0.0225);
    sight(k, 0, h * 0.7, d / 2 - 0.024, 0.018);
    flue(k, p.flue ?? "up", h, 0.5, -d * 0.15, 0.065);
    for (const [y, slot] of [[0.82, "pipered"], [0.2, "pipeblue"]]) k.cyl(slot, [w * 0.3, h * y, -d / 2 - 0.05], 0.016, 0.055, { turn: [90, 0, 0], sides: 22 });
  },
  /** Электрический котёл: узкий корпус, ТЭНы и насос за дверцей. */
  electric(k, { w, d, h }, p) {
    k.box("plate", [0, 0, -0.01], [w - 0.004, h, d - 0.022], 0.004);
    k.inside(() => {
      k.box("dark", [0, h * 0.06, d / 2 - 0.02], [w * 0.88, h * 0.88, 0.003], 0.001);
      k.cyl("steel", [-w * 0.2, h * 0.34, d / 2 - 0.012], Math.min(0.045, w * 0.16), h * 0.5, { sides: 36, bevel: 0.01 });
      for (let i = 0; i < 3; i++) k.cyl("pipered", [-w * 0.2 + (i - 1) * 0.022, h * 0.85, d / 2 - 0.012], 0.006, 0.03, { sides: 14 });
      for (let i = 0; i < 6; i++) k.box("dark", [w * 0.1 + (i % 3) * w * 0.1, h * (0.55 + 0.14 * Math.floor(i / 3)), d / 2 - 0.012], [w * 0.08, h * 0.1, 0.02], 0.002);
      k.cyl("pipeblue", [w * 0.18, h * 0.24, d / 2 - 0.016], 0.034, 0.05, { turn: [90, 0, 0], sides: 30 });
    });
    for (const y of [0.14, 0.8]) k.cyl("steel", [-w / 2 + 0.002, h * y, d / 2 - 0.0195], 0.0045, 0.05, { sides: 16 });
    k.moves({ kind: "turn", axis: "y", angle: -115 }, [-w / 2, 0.002, d / 2 - 0.018], () => {
      const slot = p.front === "glass" ? "blackglass" : "main";
      k.box(slot, [w / 2, 0, 0.009], [w, h - 0.004, 0.018], BODY[p.front] ?? 0.008, { steps: 4 });
      k.at([w / 2, 0, 0], () => controls(k, p.control ?? "touch", w, h * 0.72, 0.0185));
    });
    for (const [x, slot] of [[-0.25, "pipered"], [0.25, "pipeblue"]]) stub(k, slot, [w * x, 0, 0], p.pipes === false ? 0.02 : 0.14, 0.0105);
    k.tube("cord", [[0, 0, -d * 0.2], [0, -0.14, -d * 0.2]], 0.007, { sides: 12 });
  },
  /** Газовая колонка. */
  geyser(k, { w, d, h }, p) {
    k.box("plate", [0, 0, -0.01], [w - 0.004, h, d - 0.022], 0.004);
    innards(k, w, h, d);
    k.moves({ kind: "slide", shift: [0, 0.03, 0.22] }, [0, 0, 0], () => {
      k.box(p.front === "glass" ? "blackglass" : "main", [0, h * 0.03, d / 2 - 0.016], [w, h * 0.97, 0.03], BODY[p.front] ?? 0.016, { steps: 5 });
      for (let i = 0; i < 5; i++) k.box("dark", [0, h * 0.93 - i * 0.01, d / 2 - 0.0012], [w * 0.6, 0.004, 0.002], 0.0005);
      if (p.window !== false) sight(k, 0, h * 0.5, d / 2 - 0.0005, 0.026);
      if ((p.control ?? "dials") !== "dials") controls(k, p.control, w, h * 0.18, d / 2 - 0.0005);
      else {
        for (const s of [-1, 1]) dial(k, [s * w * 0.24, h * 0.14, d / 2 - 0.0005], 0.024, s * 60);
        k.box(DISPLAY, [0, h * 0.14 - 0.011, d / 2 - 0.001], [0.05, 0.022, 0.0016], 0.0005);
      }
    });
    ["pipered", "accent", "pipeblue"].forEach((slot, i) => stub(k, slot, [(i - 1) * w * 0.28, 0, -d * 0.1], p.pipes === false ? 0.02 : 0.14));
    flue(k, p.flue ?? "up", h, 0.35, -d * 0.05, 0.055);
  },
  /** Проточный электрический: плоский, с душем или изливом. */
  instant(k, { w, d, h }, p) {
    k.box(p.front === "glass" ? "blackglass" : "main", [0, 0, 0], [w, h, d], Math.min(d * 0.4, 0.024), { steps: 6 });
    controls(k, p.control ?? "touch", w, h * 0.55, d / 2);
    for (const [x, slot] of [[-0.3, "pipeblue"], [0.3, "pipered"]]) stub(k, slot, [w * x, 0, 0], p.pipes === false ? 0.02 : 0.1, 0.007);
    k.tube("cord", [[0, 0, 0], [0, -0.1, -d * 0.3]], 0.0045, { sides: 10 });
  },
  /** Бойлер косвенного нагрева: бак на ножках, смотровой фланец, термометр. */
  indirect(k, { w, h }, p) {
    const r = w / 2;
    for (let i = 0; i < 3; i++) k.at([0, 0, 0], () => k.cyl("dark", [r * 0.72, 0, 0], 0.016, 0.05, { sides: 18 }), { ry: i * 120 + 90 });
    k.lathe("main", [0, 0.045, 0], [[0, 0], [r * 0.9, 0], [r, 0.02], [r, h - 0.11], [r * 0.94, h - 0.07], [r * 0.4, h - 0.047], [0, h - 0.045]], { sides: 88 });
    k.lathe("metal", [0, h * 0.24, r - 0.004], [[0, 0.018], [0.075, 0.018], [0.08, 0.012], [0.08, 0]], { turn: [90, 0, 0], sides: 48 });
    for (let i = 0; i < 6; i++) k.cyl("steel", [Math.cos(i) * 0.062, h * 0.24 + Math.sin(i * 1.0472) * 0.062, r + 0.012], 0.006, 0.006, { turn: [90, 0, 0], sides: 6 });
    k.lathe("metal", [0, h * 0.72, r - 0.002], [[0, 0.006], [0.028, 0.006], [0.031, 0.003], [0.031, 0]], { turn: [90, 0, 0], sides: 40 });
    k.cyl("plate", [0, h * 0.72, r + 0.0035], 0.027, 0.001, { turn: [90, 0, 0], sides: 40 });
    k.at([0, h * 0.72, r + 0.005], () => k.box("pipered", [0, 0, 0], [0.0014, 0.02, 0.0006], 0), { rz: -38 });
    if (p.pipes !== false) for (const [y, slot] of [[0.16, "pipeblue"], [0.34, "pipeblue"], [0.55, "metal"], [0.66, "pipered"], [0.86, "pipered"]]) {
      k.cyl(slot, [0, h * y, -r - 0.06], 0.0145, 0.075, { turn: [90, 0, 0], sides: 20 });
      k.cyl("metal", [0, h * y, -r - 0.012], 0.02, 0.014, { turn: [90, 0, 0], sides: 6 });
    }
  },
  /** Накопительный: круглый, плоский или лежачий бак. */
  tank(k, { w, d, h }, p) {
    const lying = p.lying ?? w > h;
    const [long, r] = lying ? [w, Math.min(h, d) / 2] : [h, Math.min(w, d) / 2];
    const shell = [[0, 0], [r * 0.82, 0.002], [r * 0.96, 0.02], [r, 0.05], [r, long - 0.05], [r * 0.96, long - 0.02], [r * 0.82, long - 0.002], [0, long]];
    if (p.flat) {
      k.at([0, 0, 0], () => k.slab("main", [0, 0, 0], roundedRect(w, d, Math.min(w, d) * 0.38), h, { r: 0.022, steps: 6 }));
      k.box(p.front === "glass" ? "blackglass" : "plate", [0, h * 0.06, d / 2 - 0.001], [w * 0.5, h * 0.88, 0.004], 0.002);
    } else if (lying) k.lathe("main", [-w / 2, h / 2, -d / 2 + r], shell, { turn: [0, 0, -90], sides: 72 });
    else k.lathe("main", [0, 0, -d / 2 + r], shell, { sides: 72 });
    const face = p.flat ? d / 2 + 0.002 : -d / 2 + r * 2;
    if ((p.control ?? "dials") === "dials") {
      k.at([lying ? w * 0.3 : 0, 0, 0], () => dial(k, [0, h * (lying ? 0.5 : 0.2), face - 0.002], 0.022, 30));
      k.cyl("glowred", [lying ? w * 0.3 - 0.05 : 0.05, h * (lying ? 0.5 : 0.2), (p.flat ? face : Math.sqrt(r * r - (lying ? 0 : 0.0025)) - d / 2 + r) - 0.003], 0.0035, 0.004, { turn: [90, 0, 0], sides: 16 });
    } else {
      // На круглом баке панель стоит на приливе: плоская накладка иначе торчала бы по краям.
      const y = h * (lying ? 0.5 : 0.24);
      if (!p.flat && p.control !== "none") k.box("main", [0, y - 0.042, face - 0.02], [lying ? Math.min(w, 0.4) * 0.92 : 0.21, 0.084, 0.04], 0.01, { steps: 4 });
      controls(k, p.control, p.flat || lying ? Math.min(w, 0.4) : 0.22, y, face);
    }
    // У лежачего бака низ там, где кончается круглый бок.
    k.at([0, lying && !p.flat ? h / 2 - r : 0, -d / 2 + r], () => {
      for (const [s, slot] of [[-1, "pipeblue"], [1, "pipered"]]) stub(k, slot, [s * 0.05, 0.004, 0], p.pipes === false ? 0.02 : 0.15);
      // Предохранительный клапан с дренажом на холодной воде.
      k.cyl("metal", [-0.05, -0.05, 0], 0.013, 0.036, { sides: 22 });
      k.tube("clearware", [[-0.063, -0.035, 0], [-0.085, -0.045, 0], [-0.087, -0.15, 0]], 0.0035, { sides: 10 });
    });
    k.box("steel", [0, lying && !p.flat ? h / 2 + r * 0.3 : h * 0.8, -d / 2 + 0.004], [Math.min(w * 0.7, 0.3), 0.035, 0.008], 0.001);
  },
};
/** kind: wallgas, floorgas, electric, geyser, instant, indirect, tank. */
export function boiler(k, o, p) {
  (KINDS[p.kind] ?? KINDS.tank)(k, o, p);
  // Индикатор нагрева загорается, когда котёл или бак работает.
  if (p.kind !== "indirect" && !k.moving.length) k.moves(run({ kind: "show" }), [0, o.h * (p.lying ?? o.w > o.h ? 0.5 : 0.3), (p.kind === "tank" && !p.flat ? Math.min(o.w > o.h || p.lying ? o.h : o.w,
    o.d) - o.d / 2 : o.d / 2) - 0.004], () => k.cyl("glowblue", [0, 0, 0], 0.0028, 0.006, {
    turn: [90, 0, 0],
    sides: 14 }));
}
