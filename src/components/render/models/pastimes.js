/** Вещи прихожей, детской и мастерской: обувь, чемоданы, инструменты, велосипед, игрушки. */
import { bin, hollow, run, wireBasket } from "./carcass.js";
import { ellipse, roundedRect } from "../geometry.js";

/** Цвета мелких деталей: общие для всей мелочи. */
export const PAINT = ["accent", "accent2", "pipeblue", "bloom2", "leaf", "wax"];

/** Шахматная фигура: общее основание и ножка, навершие по названию. */
const piece = (k, slot, kind, c, side) => {
  const tall = { p: 0.032, r: 0.036, n: 0.042, b: 0.046, q: 0.054, k: 0.058 }[kind];
  k.lathe(slot, [0, 0, 0], [[0, 0], [c * 0.34, 0], [c * 0.34, 0.003], [c * 0.26, 0.006], [c * 0.14, 0.011], [c * 0.12, tall * 0.6], [c * 0.2, tall * 0.66], [c * 0.13, tall * 0.7], [0, tall * 0.7]], { sides: 20 });
  if (kind === "p") k.ball(slot, [0, tall * 0.84, 0], c * 0.17, { sides: 16, rows: 10 });
  if (kind === "r") { k.cyl(slot, [0, tall * 0.68, 0], c * 0.2, tall * 0.2, { sides: 20 }); for (let i = 0; i < 4; i++) k.at([0, tall * 0.88, 0], () => k.box(slot, [0, 0, c * 0.15], [c * 0.13, tall * 0.1,
    c * 0.1], 0.0004), { ry: i * 90 }); }
  if (kind === "n") k.at([0, tall * 0.66, 0], () => { k.box(slot, [0, 0, 0], [c * 0.16, tall * 0.34, c * 0.22], 0.002); k.box(slot, [0, tall * 0.16, side * c * 0.14], [c * 0.13, tall * 0.13, c * 0.26], 0.0018, {
    turn: [side * 22, 0, 0] }); for (const s of [-1, 1]) k.lathe(slot, [s * c * 0.05, tall * 0.33, -side * c * 0.04], [[c * 0.04, 0], [0, tall * 0.08]], { sides: 8 }); });
  if (kind === "b") k.lathe(slot, [0, tall * 0.7, 0], [[c * 0.1, 0], [c * 0.16, tall * 0.1], [c * 0.1, tall * 0.22], [c * 0.03, tall * 0.26], [c * 0.045, tall * 0.29], [0, tall * 0.31]], { sides: 18 });
  if (kind === "q" || kind === "k") k.lathe(slot, [0, tall * 0.7, 0], [[c * 0.12, 0], [c * 0.21, tall * 0.18], [c * 0.16, tall * 0.18], [c * 0.06, tall * 0.23], [0, tall * 0.24]], { sides: 20 });
  if (kind === "q") k.ball(slot, [0, tall * 0.95, 0], c * 0.07, { sides: 10, rows: 8 });
  if (kind === "k") { k.box(slot, [0, tall * 0.92, 0], [c * 0.05, tall * 0.13, c * 0.05], 0.0004); k.box(slot, [0, tall * 0.965, 0], [c * 0.17, c * 0.05, c * 0.05], 0.0004); }
};
export const PASTIMES = {
  lego(k, { w, h, d }, p) {
    for (let i = 0; i < (p.n ?? 22); i++) {
      const [x, z] = [Math.cos(i * 2.4) * w * 0.09 * Math.sqrt(i), Math.sin(i * 2.4) * d * 0.09 * Math.sqrt(i)];
      const y = i < 6 ? Math.min(h - 0.03, i * 0.0192) : 0;
      k.at([x * (i < 6 ? 0.06 : 1), y, z * (i < 6 ? 0.06 : 1)], () => {
        const studs = i % 3 ? 4 : 2;
        k.box(PAINT[i % 6], [0, 0, 0], [studs * 0.008, 0.0192, 0.016], 0.0006);
        for (let j = 0; j < studs; j++) for (const s of [-1, 1]) k.cyl(PAINT[i % 6], [(j - (studs - 1) / 2) * 0.008, 0.019, s * 0.004], 0.0024, 0.0018, { sides: 14, bevel: 0.0003 });
      }, { ry: i < 6 ? 0 : i * 41 });
    }
  },
  train(k, { w, h, d }, p) {
    for (const s of [-1, 1]) k.tube("legs", ellipse(w / 2 - 0.02 - (s > 0 ? 0.03 : 0), d / 2 - 0.02 - (s > 0 ? 0.03 : 0), 72).map(([x, z]) => [x, 0.004, z]), 0.004, { closed: true });
    for (let i = 0; i < 44; i++) k.at([Math.cos((i / 44) * Math.PI * 2) * (w / 2 - 0.035), 0, Math.sin((i / 44) * Math.PI * 2) * (d / 2 - 0.035)], () => k.box("legs", [0, 0, 0], [0.052, 0.003, 0.012], 0.0008), {
      ry: (-i / 44) * 360 });
    for (let i = 0; i < (p.n ?? 3); i++) k.at([Math.cos(0.4 * i) * (w / 2 - 0.035), 0.008, Math.sin(0.4 * i) * (d / 2 - 0.035)], () => {
      k.box(PAINT[i % 6], [0, 0.014, 0], [0.034, h * 0.5, 0.08], 0.006);
      k.box("dark", [0, 0.01, 0], [0.026, 0.006, 0.094], 0.002);
      k.box("legs", [0, 0.014 + h * 0.5, i ? 0 : -0.02], [0.038, 0.006, i ? 0.084 : 0.044], 0.0025);
      for (const s of [-1, 1]) for (const z of i ? [-0.022, 0, 0.022] : [-0.02]) k.box("uisky", [s * 0.017, 0.014 + h * 0.26, z], [0.001, h * 0.16, 0.013], 0);
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("dark", [x * 0.018 - 0.002, 0.012, z * 0.026], 0.012, 0.004, { turn: [0, 0, -90] });
      if (!i) k.cyl("dark", [0, h * 0.55, 0.026], 0.008, h * 0.3);
    }, { ry: -(0.4 * i * 180) / Math.PI });
  },
  keybox(k, { w, h, d }, p) {
    k.box("main", [0, 0, -d / 2 + 0.006], [w, h, 0.012], 0.002);
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.006), 0, 0], [0.012, h, d], 0.002);
    for (const y of [0, h - 0.012]) k.box("main", [0, y, 0], [w - 0.02, 0.012, d], 0.002);
    const n = p.n ?? 6;
    for (let i = 0; i < n; i++) {
      const cols = Math.ceil(n / 2);
      const [x, y] = [((i % cols) - (cols - 1) / 2) * Math.min(w * 0.27, (w * 0.84) / cols), h * (i < cols ? 0.74 : 0.36)];
      k.pipe("metal", [[x, y, -d * 0.4], [x, y, -d * 0.1], [x, y + 0.014, -d * 0.1]], 0.0025, 0.006);
      if (i % 2) k.at([x, y - 0.006, -d * 0.12], () => {
        // Ключ на кольце: головка, стержень и бородка.
        k.tube("steel", ellipse(0.008, 0.008, 20).map(([a, b]) => [a, b, 0]), 0.0008, { closed: true, sides: 6 });
        k.cyl("metal", [0, -0.017, -0.0012], 0.009, 0.0024, { turn: [90, 0, 0], sides: 24 }); k.box("metal", [0, -0.058, 0], [0.0036, 0.036, 0.002], 0.0006); k.box("metal", [0.004, -0.056, 0], [0.006, 0.01,
          0.0018], 0.0004);
      });
    }
    k.moves({ kind: "turn", axis: "y", angle: -110 }, [-w / 2, 0, d / 2], () => {
      k.box("main", [w / 2, 0, 0.006], [w, h, 0.012], 0.003);
      if (p.door === "glass") k.box("mirror", [w / 2, h * 0.1, 0.0122], [w * 0.8, h * 0.8, 0.0008], 0);
      if (p.door === "photo") { k.box("uisky", [w / 2, h * 0.12, 0.0122], [w * 0.76, h * 0.76, 0.0006], 0); k.box("leaf", [w / 2, h * 0.12, 0.0126], [w * 0.76, h * 0.26, 0.0006], 0); }
      k.ball("metal", [w * 0.93, h / 2, 0.018], 0.007, { sides: 20 });
    });
  },
  shoes(k, { w, h, d }, p) {
    const sole = { flat: 0.024, thick: 0.045, thin: 0.012 }[p.sole ?? "flat"];
    for (const s of [-1, 1]) k.at([s * w * 0.26, 0, 0], () => {
      k.slab("paper", [0, 0, 0], ellipse(w * 0.2, d / 2, 40, 2.4), sole, { r: Math.min(0.006, sole / 3) });
      if (sole > 0.02) k.tube("accent", ellipse(w * 0.2, d / 2, 60, 2.4).map(([a, b]) => [a, sole * 0.55, b]), 0.0014, { closed: true, sides: 5 });
      // Верх: сечения от носка к пятке, выше подъёма — вырез для ноги с тёмной подкладкой.
      const tall = [[0, 0.02], [0.08, 0.26], [0.3, 0.38], [0.5, 0.62], [0.62, 0.82], [0.8, 0.84], [0.95, 0.96], [1, 0.9]];
      const wide = [[0, 0.02], [0.05, 0.12], [0.25, 0.185], [0.5, 0.16], [0.8, 0.15], [0.95, 0.12], [1, 0.05]];
      const along = (list, u) => {
        const i = Math.max(1, list.findIndex((q) => q[0] >= u));
        const t = (u - list[i - 1][0]) / (list[i][0] - list[i - 1][0]);
        return list[i - 1][1] + (list[i][1] - list[i - 1][1]) * t * t * (3 - 2 * t);
      };
      const skin = (u, x) => [x * along(wide, u) * w, 0.02 + (along(tall, u) * h - 0.02) * Math.max(0, 1 - Math.abs(x) ** 2.6) ** 0.55, d * (0.48 - 0.95 * u)];
      k.sheet("main", [0, 0, 0], (u, v) => skin(u, Math.cos(Math.PI * (1 - v))), 36, 22, [d, h * 2]);
      k.ball("ink", [0, h * 0.8, -d * 0.25], [w * 0.115, h * 0.09, d * 0.13], { sides: 28 });
      // Шнурки лежат на подъёме: высота берётся с поверхности верха.
      if (p.laces !== false) for (let i = 0; i < 5; i++) k.tube("paper", [-2, -1, 0, 1, 2].map((q) => skin(0.3 + i * 0.055, q * 0.24)), 0.0022);
    });
  },
  bag(k, { w, h, d }, p) {
    k.cushion("main", [0, 0.01, 0], [w, h * 0.7, d], { r: 0.04, puff: [0.01, 0.01, 0.03] });
    // Молния, бирка и карман — то, чего не бывает у подушки.
    if (p.zip !== false) { k.box("dark", [0, 0.01 + h * 0.7 + 0.004, 0], [w * 0.8, 0.003, 0.012], 0.001); k.box("metal", [w * 0.34, 0.01 + h * 0.7 + 0.006, 0.008], [0.008, 0.003, 0.022], 0.001); }
    if (p.pocket) { k.cushion("main", [0, h * 0.1, d / 2 + 0.004], [w * 0.6, h * 0.38, 0.03], { r: 0.014, puff: [0.004, 0.004, 0.008] }); k.box("dark", [0, h * 0.44, d / 2 + 0.024], [w * 0.5, 0.004, 0.002], 0.0008); }
    if (p.strap) k.curve("leather", [[-w * 0.5, h * 0.55, 0], [-w * 0.62, h * 0.2, d * 0.5], [0, 0.012, d * 1.1], [w * 0.62, h * 0.2, d * 0.5], [w * 0.5, h * 0.55, 0]], 0.007, { flat: 0.3 });
    for (const s of [-1, 1]) for (const x of [-1, 1]) k.cyl("metal", [x * w * 0.26, h * 0.6, s * d * 0.33], 0.008, 0.004 * s, { turn: [90, 0, 0], sides: 20 });
    for (const s of [-1, 1]) k.curve("leather", [[-w * 0.26, h * 0.62, s * d * 0.3], [-w * 0.18, h * 0.96, s * d * 0.12], [w * 0.18, h * 0.96, s * d * 0.12], [w * 0.26, h * 0.62, s * d * 0.3]], 0.006);
  },
  suitcase(k, { w, h, d }, p) {
    k.box("main", [0, 0.04, 0], [w, h - 0.08, d], 0.04, { steps: 7 });
    const face = p.face ?? "ribs";
    for (const s of [-1, 1]) {
      if (face === "ribs") for (let i = -3; i <= 3; i++) k.box("main", [i * w * 0.12, 0.09, s * d * 0.5], [0.012, h - 0.2, 0.008], 0.003);
      if (face === "wave") for (let i = 0; i < 6; i++) k.box("main", [0, 0.1 + ((h - 0.24) * i) / 5, s * d * 0.5], [w * 0.8, 0.014, 0.008], 0.0035);
      if (face === "diamond") for (let i = 0; i < 4; i++) for (const t of [-1, 1]) k.box("main", [0, h * (0.28 + 0.14 * i), s * d * 0.5], [w * 0.62, 0.01, 0.008], 0.003, { turn: [0, 0, t * 24] });
    }
    // Молния по стыку половин, замок и угловые накладки.
    k.tube("dark", roundedRect(w + 0.0015, h - 0.0785, 0.04).map(([a, b]) => [a, h / 2 + b, 0]), 0.0032, { closed: true, sides: 6 });
    k.box("metal", [w / 2 + 0.002, h * 0.56, 0], [0.007, 0.07, 0.034], 0.002); for (let i = 0; i < 3; i++) k.box("print", [w / 2 + 0.0058, h * 0.57 + i * 0.013, 0], [0.0008, 0.009, 0.01], 0);
    if (p.guards) for (const x of [-1, 1]) for (const y of [0.052, h - 0.052]) for (const z of [-1, 1]) k.ball("dark", [x * (w / 2 - 0.026), y, z * (d / 2 - 0.026)], 0.0305, { sides: 20 });
    if (p.tag) k.at([w * 0.12, h - 0.03, d * 0.1], () => { k.tube("leather", [[0, 0, 0], [0, -0.03, d * 0.42]], 0.0015); k.box("accent", [0, -0.12, d * 0.42 + 0.004], [0.045, 0.085, 0.004], 0.0015); });
    k.legs(w, d, () => k.cyl("dark", [-0.012, 0.022, 0], 0.022, 0.024, { turn: [0, 0, -90] }), 0.05);
    k.moves({ kind: "slide", shift: [0, h * 0.55, 0], group: "pull" }, [0, h - 0.05, -d * 0.3], () => k.pipe("metal", [[-w * 0.2, 0.02 - h * 0.6, 0], [-w * 0.2, 0.05, 0], [w * 0.2, 0.05, 0], [w * 0.2,
      0.02 - h * 0.6, 0]],
      0.007, 0.02));
    k.moves({ kind: "slide", shift: [0, h * 0.55, 0], group: "pull" }, [0, h - 0.05, -d * 0.3], () => k.box("dark", [0, 0.038, 0], [w * 0.36, 0.024, 0.028], 0.009, { steps: 4 }));
    k.pipe("dark", [[-w * 0.16, h - 0.046, d * 0.08], [-w * 0.16, h - 0.014, d * 0.08], [w * 0.16, h - 0.014, d * 0.08], [w * 0.16, h - 0.046, d * 0.08]], 0.009, 0.02);
  },
  toolbox(k, { w, h, d }, p) {
    bin(k, "main", [0, 0, 0], [w, h * 0.55, d], 0.005);
    for (const s of [-1, 1]) { k.box("accent", [s * w * 0.32, h * 0.4, d / 2 + 0.002], [0.045, h * 0.24, 0.008], 0.002); k.box("metal", [s * w * 0.32, h * 0.46, d / 2 + 0.0065], [0.03, 0.012, 0.004], 0.001); }
    if (p.drawer) k.moves({ kind: "slide", shift: [0, 0, d * 0.6] }, [0, h * 0.05, 0], () => { k.box("dark", [0, 0, d / 2 + 0.003], [w * 0.9, h * 0.22, 0.008], 0.002); k.box("metal", [0, h * 0.09,
      d / 2 + 0.009], [w * 0.3, 0.01, 0.008], 0.003); bin(k, "dark", [0, 0, d * 0.04], [w * 0.88, h * 0.2, d * 0.92]); });
    k.inside(() => k.at([0, h * 0.34, 0], () => {
      // На съёмном лотке — молоток, разводной ключ, пассатижи и отвёртки.
      k.box("dark", [0, 0, 0], [w - 0.008, 0.005, d - 0.008], 0.001);
      k.tube("legs", [[-w * 0.4, 0.016, -d * 0.32], [w * 0.2, 0.016, -d * 0.32]], 0.011, { sides: 16 });
      k.box("steel", [w * 0.24, 0.005, -d * 0.28], [0.03, 0.026, 0.09], 0.005, { steps: 3 });
      k.box("steel", [-w * 0.12, 0.005, -d * 0.1], [w * 0.5, 0.01, 0.02], 0.003);
      k.tube("steel", ellipse(0.017, 0.02, 20).slice(2, 18).map(([x, z]) => [w * 0.17 - x, 0.011, z - d * 0.1]), 0.0062, { sides: 10 });
      for (const s of [-1, 1]) k.pipe("pipered", [[-w * 0.38, 0.012, d * 0.06 + s * 0.024], [-w * 0.18, 0.012, d * 0.06 + s * 0.016], [-w * 0.1, 0.012, d * 0.06 - s * 0.006]], 0.007, 0.03);
      k.box("steel", [-w * 0.06, 0.006, d * 0.06], [0.05, 0.012, 0.018], 0.004);
      for (let i = 0; i < 4; i++) {
        const [x, z] = [w * (i % 2 ? 0.08 : -0.36), d * (0.24 + 0.09 * Math.floor(i / 2))];
        k.cyl(["pipeblue", "wax", "pipered", "leaf"][i], [x, 0.014, z], 0.009, 0.075, { turn: [0, 0, -90], sides: 6 });
        k.cyl("steel", [x + 0.07, 0.014, z], 0.0026, 0.075, { turn: [0, 0, -90], sides: 10 });
      }
    }));
    k.moves({ kind: "turn", axis: "x", angle: -100 }, [0, h * 0.55, -d / 2], () => {
      k.box("dark", [0, 0, d / 2], [w + 0.006, h * 0.3, d + 0.006], 0.012, { steps: 4 });
      k.pipe("metal", [[-w * 0.2, h * 0.28, d / 2], [-w * 0.2, h * 0.44, d / 2], [w * 0.2, h * 0.44, d / 2], [w * 0.2, h * 0.28, d / 2]], 0.009, 0.02);
    });
  },
  drill(k, { w, h, d }, p) {
    const y = h * 0.78;
    const r = d * 0.42;
    // Корпус, редуктор и патрон — ступенями, как у настоящего шуруповёрта.
    k.lathe("main", [-w * 0.36, y, 0], [[r * 0.72, 0], [r, w * 0.03], [r, w * 0.36], [r * 0.9, w * 0.4]], { sides: 48, turn: [0, 0, -90] });
    k.lathe("dark", [w * 0.04, y, 0], [[r * 0.9, 0], [r * 0.92, w * 0.08], [r * 0.74, w * 0.12]], { sides: 48, turn: [0, 0, -90] });
    for (let i = 0; i < 20; i++) k.at([w * 0.08, y, 0], () => k.box("dark", [0, r * 0.91, 0], [w * 0.05, 0.002, 0.003], 0.0006), { rx: i * 18 });
    k.moves(run({ kind: "spin", axis: "x", speed: 24 }), [w * 0.16, y, 0], () => {
      k.lathe("dark", [0, 0, 0], [[r * 0.62, 0], [r * 0.62, w * 0.1], [r * 0.3, w * 0.17], [0, w * 0.17]], { sides: 36, turn: [0, 0, -90] });
      for (let i = 0; i < 12; i++) k.at([0, 0, 0], () => k.box("black", [w * 0.05, r * 0.61, 0], [w * 0.08, 0.002, 0.0024], 0.0004), { rx: i * 30 });
      if (p.bit !== "none") k.cyl("steel", [w * 0.1, 0, 0], p.bit === "screw" ? 0.0032 : 0.0026, w * 0.24, { turn: [0, 0, -90], sides: p.bit === "screw" ? 6 : 16 });
      if (p.bit === "drill" || !p.bit) k.tube("metal", Array.from({ length: 50 }, (_, i) => [w * (0.19 + 0.14 * (i / 49)), Math.cos(i * 0.7) * 0.0027, Math.sin(i * 0.7) * 0.0027]), 0.0007, { sides: 5 });
    });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box("dark", [-w * 0.32 + i * 0.008, y - 0.012, s * r * 0.985], [0.003, 0.024, 0.0016], 0.0005);
    k.at([-w * 0.16, h * 0.16, 0], () => { k.box("main", [0, 0, 0], [0.036, h * 0.56, d * 0.5], 0.013, { steps: 5 }); k.box("dark", [-0.003, 0.012, 0], [0.036, h * 0.4, d * 0.51], 0.013, {
      steps: 5 }); k.box("accent", [0.02, h * 0.36, 0], [0.012, 0.03, d * 0.24], 0.005, { steps: 4 }); }, { rz: -8 });
    k.box("dark", [-w * 0.2, h * 0.1, 0], [w * 0.4, h * 0.1, d * 0.92], 0.01, { steps: 4 });
    k.box("main", [-w * 0.2, 0, 0], [w * 0.42, h * 0.12, d], 0.009, { steps: 4 });
    for (let i = 0; i < 3; i++) k.cyl("glowblue", [-w * 0.2 + (i - 1) * 0.009, h * 0.06, d / 2], 0.0022, 0.0008, { turn: [90, 0, 0], sides: 12 });
    k.moves(run({ kind: "show" }), [w * 0.02, h * 0.58, 0], () => k.cyl("glow", [0, 0, 0], 0.005, 0.004, { turn: [0, 0, -70], sides: 16 }));
  },
  paint(k, { w, h }, p) {
    k.cyl("main", [0, 0, 0], w * 0.48, h * 0.94, { sides: 48, bevel: 0.002 });
    k.box("paper", [0, h * 0.2, w * 0.4], [w * 0.5, h * 0.5, w * 0.17], 0.001);
    k.inside(() => k.cyl("accent", [0, h * 0.941, 0], w * 0.45, 0.001, { sides: 48 }));
    k.moves({ kind: "slide", shift: [w * 0.95, -h * 0.93, 0] }, [0, 0, 0], () => k.lathe("steel", [0, h * 0.945, 0], [[0, 0], [w * 0.42, 0], [w * 0.44, h * 0.03], [w * 0.5, h * 0.03], [w * 0.5, 0]], { sides: 48 }));
    if (p.brush) k.at([w * 0.75, 0, w * 0.2], () => { k.box("legs", [0, 0.002, 0.06], [0.026, 0.012, 0.12], 0.005, { steps: 4 }); k.box("steel", [0, 0.001, -0.015], [0.05, 0.014, 0.035], 0.002); k.box("grass",
      [0, 0.002, -0.055], [0.046, 0.011, 0.05], 0.003); k.box("accent", [0, 0.0015, -0.075], [0.047, 0.0125, 0.022], 0.004); }, { ry: -24 });
    if (p.drip !== false) for (const [a, l] of [[0.2, 0.3], [0.5, 0.16], [-0.3, 0.22]]) k.at([Math.sin(a) * w * 0.481, h * (0.93 - l), Math.cos(a) * w * 0.481], () => k.ball("accent", [0, 0, 0], [0.006,
      h * l * 0.5, 0.0024], { sides: 14 }), { ry: a * 57 });
    k.curve("metal", [[-w * 0.48, h * 0.86, 0], [-w * 0.3, h * 0.62, w * 0.46], [w * 0.3, h * 0.62, w * 0.46], [w * 0.48, h * 0.86, 0]], 0.0022);
  },
  extension(k, { w, h, d }, p) {
    k.box("main", [0, 0, 0], [w, h * 0.8, d], 0.008, { steps: 3 });
    const usb = p.usb ? 0.05 : 0;
    const left = p.key === false ? 0 : 0.034;
    const n = p.n ?? Math.max(2, Math.round((w - usb - left) / 0.05));
    const own = (w - usb - left - 0.012) / n;
    for (let i = 0; i < n; i++) k.at([-w / 2 + left + 0.006 + own * (i + 0.5), h * 0.8, 0], () => {
      const r = Math.min(own * 0.46, d * 0.4);
      // Гнездо утоплено: воротник, дно, два отверстия и заземляющие скобы.
      k.lathe("main", [0, 0, 0], [[r, 0], [r, 0.0014], [r * 0.9, 0.0014], [r * 0.88, 0.0004]], { sides: 40 }); k.cyl("dark", [0, 0.0004, 0], r * 0.88, 0.0006, { sides: 36 });
      for (const s of [-1, 1]) { k.cyl("black", [s * 0.0095, 0.001, 0], 0.0027, 0.0006, { sides: 12 }); k.box("steel", [0, 0.0009, s * r * 0.78], [0.005, 0.002, 0.003], 0.0005); }
    }, { ry: p.slant ? 45 : 0 });
    if (left) { k.box("dark", [-w / 2 + 0.018, h * 0.8 - 0.001, 0], [0.016, 0.003, 0.026], 0.001); k.box("pipered", [-w / 2 + 0.018, h * 0.8, 0], [0.013, 0.005, 0.022], 0.002, { turn: [6, 0, 0] }); }
    if (usb) for (const z of [-1, 0, 1]) k.box(z ? "black" : "steel", [w / 2 - 0.026, h * 0.8, z * 0.012], [0.013, 0.0008, z ? 0.0055 : 0.003], 0.0002);
    if (p.surge) { k.cyl("glowblue", [w / 2 - 0.008, h * 0.8, d * 0.32], 0.002, 0.0008, { sides: 12 }); k.box("paper", [0, h * 0.3, d / 2], [w * 0.3, h * 0.24, 0.0006], 0); }
    for (const s of [-1, 1]) k.cyl("steel", [s * (w / 2 - 0.006), h * 0.795, d * 0.38], 0.0024, 0.001, { sides: 14 });
    k.cyl("dark", [-w / 2 + 0.002, h * 0.4, 0], 0.0062, 0.026, { turn: [0, 0, 90], sides: 20 });
    k.curve("cord", [[-w / 2 - 0.02, h * 0.4, 0], [-w / 2 - 0.08, 0.004, 0.02], [-w / 2 - 0.18, 0.004, -0.06], [-w / 2 - 0.3, 0.004, 0]], 0.004);
    k.at([-w / 2 - 0.3, 0.0, 0], () => { k.cyl("dark", [-0.002, 0.018, 0], 0.017, 0.034, { turn: [0, 0, 90], sides: 28, bevel: 0.004 }); for (const s of [-1, 1]) k.cyl("steel", [-0.036, 0.018, s * 0.0095],
      0.0024, 0.019, { turn: [0, 0, 90], sides: 12 }); });
  },
  extinguisher(k, { w, h }, p) {
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.38, 0], [w * 0.42, 0.012], [w * 0.42, h * 0.68], [w * 0.22, h * 0.8], [w * 0.12, h * 0.84], [0, h * 0.84]], { sides: 44 });
    k.box("paper", [0, h * 0.26, w * 0.405], [w * 0.5, h * 0.26, 0.03], 0.012); k.box("pipered", [0, h * 0.46, w * 0.4215], [w * 0.36, 0.012, 0.0006], 0);
    k.cyl("uiamber", [0, h * 0.84, 0], w * 0.11, h * 0.05, { sides: 24 });
    k.box("dark", [0, h * 0.89, 0.02], [0.02, h * 0.022, w * 0.7], 0.004); k.at([0, h * 0.925, -0.01], () => k.box("dark", [0, 0, w * 0.1], [0.02, h * 0.02, w * 0.72], 0.004), { rx: -12 });
    k.cyl("metal", [0.012, h * 0.865, 0], w * 0.1, 0.012, { turn: [0, 0, -90], sides: 32 }); k.cyl("paper", [0.0242, h * 0.865, 0], w * 0.085, 0.0006, { turn: [0, 0, -90], sides: 32 }); k.box("leaf", [0.025,
      h * 0.875, 0], [0.0004, 0.006, 0.014], 0);
    k.tube("steel", ellipse(0.011, 0.011, 20).map(([a, b]) => [-0.018, h * 0.9 + a, b - 0.01]), 0.0012, { closed: true, sides: 6 });
    if (p.mount === "bracket") { k.box("steel", [0, h * 0.2, -w * 0.45], [0.03, h * 0.6, 0.004], 0.001); k.tube("steel", ellipse(w * 0.425, w * 0.425, 48).map(([a, b]) => [a, h * 0.6, b]), 0.0036, {
      closed: true, sides: 8 }); }
    if (p.mount === "stand") { k.box("metal", [0, 0.001, 0], [w * 1.05, 0.006, w * 1.05], 0.003); for (const s of [-1, 1]) k.tube("metal", [[s * w * 0.48, 0.004, -w * 0.46], [s * w * 0.48, h * 0.36, -w * 0.46]],
      0.006); k.tube("metal", [[-w * 0.48, h * 0.36, -w * 0.46], [w * 0.48, h * 0.36, -w * 0.46]], 0.006); }
    k.curve("dark", [[0, h * 0.86, -0.03], [w * 0.5, h * 0.7, -0.03], [w * 0.48, h * 0.3, 0]], 0.008);
  },
  firstaid(k, { w, h, d }, p) {
    // Лежит на задней стенке: ящик глубиной d, крышка на петлях слева, внутри полка с лекарствами.
    hollow(k, "main", [0, 0, -d * 0.12], [w, h, d * 0.76], 0.006, { lining: "paper" });
    k.inside(() => {
      k.box("paper", [0, h * 0.5, -d * 0.12], [w - 0.014, 0.004, d * 0.7], 0);
      for (let i = 0; i < 4; i++) k.cyl(PAINT[i], [(i - 1.5) * w * 0.2, h * 0.5 + 0.004, -d * 0.1], w * 0.055, h * (0.2 + 0.05 * (i % 3)), { sides: 24 });
      for (let i = 0; i < 3; i++) k.box(["lid", "accent2", "accent"][i], [(i - 1) * w * 0.28, 0.007, -d * 0.1], [w * 0.22, h * (0.14 + 0.06 * i), d * 0.4], 0.001);
      k.cyl("ivory", [w * 0.28, 0.0065 + h * 0.26 + w * 0.06, -d * 0.1], w * 0.06, w * 0.08, { turn: [90, 0, 0], sides: 28 });
    });
    k.moves({ kind: "turn", axis: "y", angle: -112 }, [-w / 2, 0, d * 0.26], () => {
      k.box("main", [w / 2, 0, d * 0.12], [w, h, d * 0.23], 0.006, { steps: 4 });
      k.box("metal", [w * 0.94, h / 2 - 0.02, d * 0.236], [0.01, 0.04, 0.008], 0.003);
      if (p.cross !== false) for (const [a, b] of [[0.34, 0.1], [0.1, 0.34]]) k.box(p.green ? "leaf" : "pipered", [w / 2, h / 2 - (w * b) / 2, d * 0.235], [w * a, w * b, 0.002], 0.0005);
    });
  },
  parcel(k, { w, h, d }, p) {
    // Клапаны коробки раскрываются в стороны, внутри бумага и покупка.
    bin(k, "lid", [0, 0, 0], [w, h - 0.004, d], 0.004);
    k.inside(() => { k.ball("paper", [-w * 0.16, h * 0.2 + 0.003, 0], [w * 0.26, h * 0.2, d * 0.36], { sides: 14, rows: 8 }); k.box("accent2", [w * 0.12, 0.004, 0], [w * 0.4, h * 0.42, d * 0.5], 0.004); });
    for (const s of [-1, 1]) k.moves({ kind: "turn", axis: "z", angle: -s * 128, group: "flaps" }, [(s * w) / 2, h - 0.004, 0], () => {
      k.box("lid", [(-s * w) / 4, 0, 0], [w / 2 - 0.0006, 0.004, d], 0.0008);
      k.box("wax", [-s * (w / 2 - 0.0135), 0.004, 0], [0.025, 0.0006, d], 0);
    });
    k.box("paper", [w * 0.24, h * 0.5, d / 2], [w * 0.3, h * 0.26, 0.001], 0);
    for (let i = 0; i < 14; i++) k.box("ink", [w * 0.12 + i * w * 0.0175, h * 0.53, d / 2 + 0.0006], [w * (0.004 + ((i * 7) % 3) * 0.003), h * 0.08, 0.0003], 0);
    for (let i = 0; i < 3; i++) k.box("ink", [w * 0.2, h * (0.66 + i * 0.03), d / 2 + 0.0006], [w * (0.18 - i * 0.03), h * 0.008, 0.0003], 0);
    if (p.fragile) k.box("pipered", [-w * 0.24, h * 0.3, d / 2], [w * 0.34, h * 0.16, 0.0008], 0);
    if (p.bow) { for (const [a, b] of [[0.03, d + 0.002], [w + 0.002, 0.03]]) k.box("accent", [0, 0, 0], [a, h + 0.0022, b], 0.0006); for (const s of [-1, 1]) k.at([0, h + 0.02, 0], () => k.tube("accent",
      ellipse(0.034, 0.018, 28).map(([a, b]) => [a + 0.034, b, 0]), 0.004, { closed: true, sides: 8, flat: 2.6 }), { ry: s > 0 ? 20 : 200 }); k.ball("accent", [0, h + 0.016, 0], 0.012); }
  },
  crates(k, { w, h, d }, p) {
    const n = p.n ?? Math.max(1, Math.round(h / 0.3));
    for (let i = 0; i < n; i++) k.at([0, (h * i) / n, 0], () => {
      bin(k, "main", [0, 0, 0], [w, h / n - 0.01, d], 0.004);
      for (const s of [-1, 1]) k.box("dark", [0, (h / n) * 0.68, (s * d) / 2], [w * 0.28, 0.024, 0.002], 0.001);
      if (p.label) { k.box("metal", [0, (h / n) * 0.3, d / 2 + 0.0004], [w * 0.2, 0.05, 0.0016], 0.001); k.box("paper", [0, (h / n) * 0.3 + 0.006, d / 2 + 0.0014], [w * 0.17, 0.038, 0.0008], 0); }
      if (p.ribs !== false) for (const s of [-1, 1]) for (let q = 1; q < 5; q++) k.box("main", [-w / 2 + (w * q) / 5, 0.012, (s * d) / 2], [0.008, (h / n) * 0.5, 0.006], 0.002);
      if (!p.empty) k.inside(() => { for (let j = 0; j < 4; j++) k.cushion(["towel", "accent2", "sheet", "accent"][(i + j) % 4], [(j - 1.5) * w * 0.22, 0.008, 0], [w * 0.2, (h / n) * 0.62, d * 0.8], { r: 0.02, puff: [0,
        0.008, 0] }); });
      k.moves({ kind: "slide", shift: [0, i === n - 1 ? (h / n) * 0.5 : 0, d * 0.75], group: `lid${i}` }, [0, h / n - 0.014, 0], () => k.box("main", [0, 0, 0], [w + 0.006, 0.013, d + 0.006], 0.004, { steps: 3 }));
    });
  },
  tires(k, { w, h }, p) {
    const n = p.n ?? 4;
    for (let i = 0; i < n; i++) k.at([0, (h * i) / n, 0], () => {
      k.lathe("dark", [0, 0, 0], [[w * 0.3, 0.01], [w * 0.46, 0], [w * 0.5, 0.03], [w * 0.5, h / n - 0.03], [w * 0.46, h / n - 0.004], [w * 0.3, h / n - 0.014], [w * 0.3, 0.01]], { sides: 64 });
      for (let j = 0; j < 36; j++) k.at([0, 0.03, 0], () => k.box("black", [0, 0, w * 0.5], [0.012, h / n - 0.06, 0.006], 0.001), { ry: j * 10 });
      if (p.rims) { k.cyl("metal", [0, (h / n) * 0.62, 0], w * 0.09, 0.012, { sides: 36 }); for (let q = 0; q < 10; q++) k.at([0, (h / n) * 0.6, 0], () => k.box("metal", [0, 0, w * 0.18], [0.022, 0.016,
        w * 0.24], 0.005, { steps: 3 }), { ry: q * 36 }); k.lathe("metal", [0, 0.012, 0], [[w * 0.31, 0], [w * 0.285, 0.02], [w * 0.285, h / n - 0.05], [w * 0.31, h / n - 0.028]], { sides: 64 }); }
      if (p.cover) k.lathe("accent", [0, 0.004, 0], [[w * 0.505, 0], [w * 0.507, h / n - 0.008], [w * 0.4, h / n - 0.002], [0, h / n - 0.004]], { sides: 64 });
    });
  },
  bicycle(k, { w, h, d }, p) {
    const kind = p.frame ?? "city";
    const r = Math.min(kind === "kids" ? 0.24 : 0.35, w * 0.2, h * 0.36);
    const [back, front] = [-w / 2 + r, w / 2 - r];
    const fat = kind === "mtb" ? 0.026 : kind === "road" ? 0.0125 : 0.019;
    const wheel = (x, steer) => k.at([x, r, 0], () => k.moves(run({ kind: "spin", axis: "z", speed: -8 }), [0, 0, 0], () => {
      k.tube("rubber", ellipse(r - fat, r - fat, 88).map(([a, b]) => [a, b, 0]), fat, { closed: true });
      if (kind === "mtb") for (let i = 0; i < 56; i++) k.at([0, 0, 0], () => k.box("rubber", [((i % 3) - 1) * 0, r - 0.004, ((i % 3) - 1) * 0.013], [0.012, 0.006, 0.009], 0.001), { rz: (i * 360) / 56 });
      k.tube("metal", ellipse(r - fat * 2.1, r - fat * 2.1, 80).map(([a, b]) => [a, b, 0]), 0.0085, { closed: true, flat: 1.4 });
      k.cyl("metal", [0, 0, -0.035], 0.017, 0.07, { turn: [90, 0, 0], sides: 28 }); for (const s of [-1, 1]) k.cyl("metal", [0, 0, s * 0.03 - 0.002], 0.027, 0.004, { turn: [90, 0, 0], sides: 32 });
      // Спицы идут от фланцев втулки по касательной, крест-накрест.
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; const b = a + (i % 4 < 2 ? 0.5 : -0.5); const s = i % 2 ? 1 : -1; k.tube("metal", [[Math.cos(b) * 0.024, Math.sin(b) * 0.024, s * 0.03],
        [Math.cos(a) * (r - fat * 2.2), Math.sin(a) * (r - fat * 2.2), 0]], 0.0009, { sides: 4 }); }
      if (steer || kind !== "city") { k.cyl("steel", [0, 0, -0.0445], 0.075, 0.0018, { turn: [90, 0, 0], sides: 48 }); }
      // Катафоты пристёгнуты к двум спицам.
      for (const i of [3, 17]) { const a = (i / 28) * Math.PI * 2; const b = a + (i % 4 < 2 ? 0.5 : -0.5); const at = [Math.cos, Math.sin].map((f) => f(b) * 0.0096 + f(a) * (r - fat * 2.2) * 0.6);
        k.at([...at, 0.012], () => k.box("uiamber", [0, -0.008, 0], [0.036, 0.016, 0.012], 0.003), { rz: (a * 180) / Math.PI - 90 }); }
    }));
    wheel(back, false); wheel(front, true);
    const [bb, seat] = [[-w * 0.05, r * 0.92, 0], [-w * 0.15, h * (kind === "lady" ? 0.66 : 0.74), 0]];
    const [head, neck] = [[w * 0.225, h * (kind === "road" ? 0.76 : 0.78), 0], [w * 0.25, h * 0.66, 0]];
    const tube = kind === "mtb" ? 0.02 : 0.0155;
    k.tube("main", [bb, neck], tube * 1.15); k.tube("main", [bb, seat], tube); k.tube("main", [head, neck], tube * 1.25);
    if (kind === "lady") k.curve("main", [[-w * 0.12, h * 0.5, 0], [w * 0.05, h * 0.44, 0], [neck[0] - 0.004, neck[1] + 0.02, 0]], tube); else k.tube("main", [[seat[0] + 0.006, seat[1] - 0.03, 0], [head[0],
      head[1] - 0.02, 0]], tube);
    for (const s of [-1, 1]) {
      k.pipe("main", [[bb[0], bb[1], s * 0.022], [bb[0] - 0.08, bb[1], s * 0.045], [back, r, s * 0.052]], 0.0095, 0.03);
      k.pipe("main", [[seat[0], seat[1] - 0.03, s * 0.014], [seat[0] - 0.05, seat[1] - 0.09, s * 0.046], [back, r, s * 0.052]], 0.008, 0.03);
      k.pipe(kind === "mtb" ? "dark" : "main", [[neck[0] + 0.004, neck[1] - 0.012, s * 0.03], [neck[0] + 0.02, neck[1] - 0.05, s * 0.05], [front, r, s * 0.052]], kind === "mtb" ? 0.016 : 0.011, 0.03);
      k.cyl("steel", [back, r, s * 0.052 - 0.004], 0.009, 0.008, { turn: [90, 0, 0], sides: 6 }); k.cyl("steel", [front, r, s * 0.052 - 0.004], 0.009, 0.008, { turn: [90, 0, 0], sides: 6 });
    }
    k.box(kind === "mtb" ? "dark" : "main", [neck[0] + 0.004, neck[1] - 0.022, 0], [0.03, 0.022, 0.085], 0.008);
    // Привод: звёзды, шатуны, педали, цепь поверху и понизу.
    k.moves(run({ kind: "spin", axis: "z", speed: -4 }), [bb[0], bb[1], 0], () => {
      k.cyl("metal", [0, 0, 0.044], 0.085, 0.004, { turn: [90, 0, 0], sides: 60 }); for (let i = 0; i < 32; i++) k.at([0, 0, 0.044], () => k.box("metal", [0, 0.084, 0.002], [0.007, 0.006, 0.003], 0.0006), {
        rz: i * 11.25 });
      k.cyl("dark", [0, 0, -0.06], 0.018, 0.12, { turn: [90, 0, 0], sides: 24 });
      for (const s of [-1, 1]) k.at([0, 0, s * 0.064], () => { k.box("metal", [0, 0, 0], [0.022, 0.17, 0.012], 0.005); k.box("dark", [0, 0.158, s * 0.052], [0.09, 0.02, 0.085], 0.006); for (const x of [-1,
        1]) k.box("uiamber", [x * 0.0452, 0.163, s * 0.052], [0.001, 0.009, 0.05], 0); }, { rz: s > 0 ? 200 : 20 });
    });
    for (let i = 0; i < 5; i++) k.cyl("steel", [back, r, 0.034 + i * 0.0032], 0.045 - i * 0.006, 0.002, { turn: [90, 0, 0], sides: 40 });
    for (const [a, b] of [[0.084, 0.034], [-0.084, -0.034]]) k.tube("dark", [[bb[0], bb[1] + a, 0.046], [back, r + b, 0.044]], 0.0032, { sides: 6, flat: 1.6 });
    k.tube("metal", [[seat[0], seat[1] - 0.02, 0], [seat[0] - w * 0.02, h * 0.9, 0]], 0.0125); k.cyl("dark", [seat[0] - 0.001, seat[1] - 0.012, 0], 0.02, 0.018, { sides: 24 });
    // Седло: широкое сзади, узкий нос; рельсы снизу.
    k.at([seat[0] - w * 0.02, h * 0.9, 0], () => { k.box("steel", [0, -0.012, 0], [0.036, 0.016, 0.05], 0.003); k.slab("leather", [0, 0.012, 0], Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2; const x = Math.cos(a) * 0.135; return [x + 0.02,
      Math.sin(a) * (x < 0 ? 0.075 : 0.075 - 0.055 * Math.min(1, (x / 0.135) * 1.5))]; }), 0.036, { r: 0.016, steps: 5 }); for (const s of [-1, 1]) k.pipe("steel", [[-0.07, 0.014, s * 0.02], [-0.03, -0.004,
        s * 0.02], [0.05, -0.004, s * 0.02], [0.1, 0.014, s * 0.012]], 0.0035, 0.02); });
    const bar = p.bar ?? { city: "swept", lady: "swept", mtb: "flat", road: "drop", kids: "flat" }[kind];
    k.tube("metal", [[head[0], head[1], 0], [head[0] - 0.006, h * 0.93, 0]], 0.0135); k.tube("dark", [[head[0] - 0.006, h * 0.93, 0], [head[0] + 0.05, h * 0.95, 0]], 0.0145);
    const [hx, hy] = [head[0] + 0.05, h * 0.95];
    for (const s of [-1, 1]) {
      if (bar === "flat") { k.tube("dark", [[hx, hy, 0], [hx - 0.02, hy + 0.004, s * d * 0.34]], 0.0115); k.tube("rubber", [[hx - 0.02, hy + 0.004, s * d * 0.32], [hx - 0.028, hy + 0.005, s * d / 2]], 0.0155); }
      if (bar === "swept") { k.pipe("metal", [[hx, hy, 0], [hx + 0.01, hy + 0.03, s * d * 0.22], [hx - 0.05, hy + 0.04, s * d * 0.42], [hx - 0.13, hy + 0.035, s * d * 0.47]], 0.0115, 0.05); k.tube("rubber",
        [[hx - 0.09, hy + 0.0375, s * d * 0.448], [hx - 0.19, hy + 0.032, s * d * 0.485]], 0.0155); }
      if (bar === "drop") k.pipe("rubber", [[hx, hy, 0], [hx, hy, s * d * 0.4], [hx + 0.08, hy - 0.01, s * d * 0.44], [hx + 0.09, hy - 0.1, s * d * 0.46], [hx - 0.02, hy - 0.13, s * d * 0.48]], 0.014, 0.04);
      k.at([0, bar === "swept" ? 0.034 : 0, 0], () => k.pipe("dark", [[hx + { swept: -0.02, flat: -0.018, drop: -0.006 }[bar], hy, s * d * 0.3], [hx + 0.05, hy - 0.012, s * d * 0.32], [hx + 0.045, hy - 0.02,
        s * d * 0.46]],
        0.0036, 0.014));
      k.curve("cord", [[hx - 0.004, hy + (bar === "swept" ? 0.034 : 0), s * d * 0.28], [hx + 0.07, hy - 0.08, s * 0.04], [neck[0] + 0.01, neck[1] + 0.02, s * 0.022]], 0.0022, { sides: 6 });
    }
    if (p.lights !== false) { k.tube("dark", [[hx - 0.004, hy, 0], [hx + 0.024, hy - 0.055, 0]], 0.005, { sides: 12 }); k.lathe("dark", [hx + 0.018, hy - 0.06, 0], [[0.012, 0], [0.022, 0.03]], { sides: 28,
      turn: [0, 0, -90] }); k.cyl("glow", [hx + 0.047, hy - 0.06, 0], 0.02, 0.002, { turn: [0, 0,
      -90], sides: 28 }); k.box("glowred", [seat[0] - w * 0.01 - 0.016, h * 0.82, 0], [0.012, 0.03, 0.022], 0.004); }
    if (p.fenders ?? kind === "city") for (const x of [back, front]) k.tube("main", Array.from({ length: 26 }, (_, i) => {
      const a = (x === back ? 0.55 : 0.35) + (i / 25) * (x === back ? 2.7 : 2); return [x + Math.cos(a) * (r + 0.022), r + Math.sin(a) * (r + 0.022), 0]; }), 0.0055, { flat: 5 });
    if (p.rack) { for (const s of [-1, 1]) { k.tube("dark", [[back - 0.1, r * 2 + 0.06, s * 0.05], [back + 0.24, r * 2 + 0.06, s * 0.05]], 0.0055); k.tube("dark", [[back, r, s * 0.056], [back - 0.02,
      r * 2 + 0.06, s * 0.05]], 0.0045); } for (let i = 0; i < 5; i++) k.tube("dark", [[back - 0.1 + i * 0.08, r * 2 + 0.06, -0.05], [back - 0.1 + i * 0.08, r * 2 + 0.06, 0.05]], 0.0045); }
    if (p.basket) k.at([hx + 0.13, hy - 0.2, 0], () => wireBasket(k, "dark", [0, 0, 0], [0.24, 0.2, Math.min(0.34, d * 0.7)], 0.035));
    if (p.bottle) {
      // Фляга лежит вдоль нижней трубы в держателе.
      const [dx, dy] = [neck[0] - bb[0], neck[1] - bb[1]];
      const long = Math.hypot(dx, dy);
      k.at([bb[0] + dx * 0.34, bb[1] + dy * 0.34, 0], () => {
        const x = -(tube * 1.15 + 0.04);
        k.lathe("accent", [x, 0, 0], [[0, 0], [0.034, 0], [0.035, 0.1], [0.03, 0.115], [0.034, 0.13], [0.034, 0.16], [0.012, 0.175], [0.012, 0.19], [0, 0.19]], { sides: 32 });
        for (const y of [0.02, 0.09]) k.tube("steel", ellipse(0.037, 0.037, 40).map(([a, b]) => [x + a, y, b]), 0.0025, { closed: true, sides: 8 });
        k.box("steel", [x + 0.038, 0.01, 0], [0.006, 0.12, 0.014], 0.002);
      }, { rz: (-Math.asin(dx / long) * 180) / Math.PI });
    }
    k.tube("dark", [[-w * 0.08, r * 0.8, 0.04], [-w * 0.16, 0.012, 0.14]], 0.007);
    if (kind === "kids") for (const s of [-1, 1]) { k.pipe("metal", [[back, r, s * 0.06], [back, r, s * 0.14], [back, 0.06, s * 0.17]], 0.007, 0.02); k.cyl("rubber", [back, 0.055, s * 0.17 - 0.012], 0.055,
      0.024, { turn: [90, 0, 0], sides: 36 }); }
  },
  stroller(k, { w, h, d }, p) {
    for (const x of [-1, 1]) {
      k.cyl("dark", [x * w * 0.42 - 0.02, 0.13, -d * 0.28], 0.13, 0.04, { turn: [0, 0, -90], sides: 44 });
      k.cyl("dark", [x * w * 0.36 - 0.015, 0.09, d * 0.38], 0.09, 0.03, { turn: [0, 0, -90], sides: 40 });
      k.tube("metal", [[x * w * 0.4, 0.13, -d * 0.28], [x * w * 0.38, h * 0.5, d * 0.1]], 0.011);
      k.tube("metal", [[x * w * 0.36, 0.1, d * 0.38], [x * w * 0.4, h * 0.94, -d * 0.44]], 0.012);
    }
    k.tube("leather", [[-w * 0.4, h * 0.94, -d * 0.44], [w * 0.4, h * 0.94, -d * 0.44]], 0.016);
    for (const x of [-1, 1]) { for (const [px, py, pz, r] of [[x * w * 0.42 - 0.021, 0.13, -d * 0.28, 0.08], [x * w * 0.36 - 0.016, 0.09, d * 0.38, 0.055]]) { k.cyl("metal", [px, py, pz], r,
      r > 0.06 ? 0.042 : 0.032, { turn: [0, 0, -90], sides: 40 }); for (let i = 0; i < 5; i++) k.at([px, py, pz], () => k.box("dark", [0.02, 0.03, 0], [r > 0.06 ? 0.045 : 0.035, r * 0.5, 0.012], 0.004), {
        rx: i * 72 }); } }
    k.tube("metal", [[-w * 0.4, 0.13, -d * 0.28], [w * 0.4, 0.13, -d * 0.28]], 0.008);
    if (p.basket !== false) { k.sheet("mesh", [0, 0.16, 0.02], (u, v) => [(v - 0.5) * w * 0.7, 0.09 * Math.abs(v * 2 - 1) ** 3 + 0.05 * Math.abs(u * 2 - 1) ** 4, (u - 0.5) * d * 0.6], 10, 16, [0.4, 0.4]); }
    if (p.cup) { k.pipe("dark", [[w * 0.4, h * 0.78, -d * 0.3], [w * 0.52, h * 0.78, -d * 0.3]], 0.005, 0.01); k.lathe("dark", [w * 0.56, h * 0.7, -d * 0.3], [[0.034, 0], [0.04, 0.1]], { sides: 28 }); }
    k.cushion("main", [0, h * 0.4, 0.02], [w * 0.74, 0.18, d * 0.7], { r: 0.07, puff: [0.02, 0.02, 0.02] });
    if (p.seat) { k.at([0, h * 0.46, -d * 0.1], () => k.cushion("accent", [0, 0, 0], [w * 0.56, h * 0.36, 0.05], { r: 0.024, puff: [0.004, 0.004, 0.01] }), { rx: -22 }); k.pipe("leather", [[-w * 0.36, h * 0.5,
      0], [-w * 0.34, h * 0.62, d * 0.3], [w * 0.34, h * 0.62, d * 0.3], [w * 0.36, h * 0.5, 0]], 0.012, 0.08); for (const s of [-1, 1]) k.box("dark", [s * 0.06, h * 0.5, d * 0.02], [0.024, h * 0.24, 0.006],
        0.002, { turn: [-22, 0, 0] }); }
    k.moves({ kind: "turn", axis: "x", angle: -48 }, [0, h * 0.56, -d * 0.12], () => k.sheet("main", [0, 0, 0], (u, v) => {
      const [a, b] = [u * Math.PI * 0.6, (v - 0.5) * Math.PI];
      return [Math.sin(b) * w * 0.37, Math.cos(b) * Math.sin(a + 0.3) * h * 0.3, -Math.cos(a) * d * 0.24];
    }, 16, 28, [0.5, 0.8]));
  },
  trampoline(k, { w, h }, p) {
    k.tube("metal", ellipse(w / 2 - 0.02, w / 2 - 0.02, 80).map(([x, z]) => [x, h, z]), 0.018, { closed: true });
    k.cyl("mesh", [0, h + 0.003, 0], w * 0.402, 0.004, { sides: 72 });
    k.lathe("main", [0, h + 0.004, 0], [[w * 0.4, 0], [w * 0.41, 0.014], [w * 0.5, 0.014], [w * 0.51, 0]], { sides: 72 });
    const n = p.n ?? 6;
    for (let i = 0; i < n; i++) k.at([0, 0, 0], () => { k.tube("metal", [[w * 0.42, 0.012, 0], [w * 0.46, h, 0]], 0.014); k.cyl("rubber", [w * 0.42, 0, 0], 0.02, 0.03, { sides: 20 }); }, { ry: (i * 360) / n });
    for (let i = 0; i < 48; i++) k.at([0, h, 0], () => k.tube("steel", [[w * 0.4, 0, 0], [w * 0.47, 0, 0]], 0.0035, { sides: 6 }), { ry: i * 7.5 });
    if (p.bar) { for (const s of [-1, 1]) k.pipe("metal", [[s * w * 0.3, 0.05, -w * 0.36], [s * w * 0.3, h + 0.75, -w * 0.4], [0, h + 0.75, -w * 0.4]], 0.014, 0.06); k.tube("rubber", [[-w * 0.2, h + 0.75,
      -w * 0.4], [w * 0.2, h + 0.75, -w * 0.4]], 0.021); }
    if (p.net) { for (let i = 0; i < 6; i++) k.at([0, 0, 0], () => k.tube("rubber", [[w * 0.505, h * 0.4, 0], [w * 0.505, h + 1.2, 0]], 0.018), { ry: i * 60 + 30 }); k.lathe("net", [0, h, 0], [[w * 0.495, 0],
      [w * 0.495, 1.18]], { sides: 72 }); }
  },
  dollhouse(k, { w, h, d }, p) {
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.007), 0, 0], [0.014, h * 0.7, d], 0.002);
    for (const y of [0, h * 0.35, h * 0.69]) k.box("main", [0, y, 0], [w - 0.028, 0.012, d], 0.001);
    k.box("accent2", [0, 0, -d / 2 + 0.004], [w - 0.028, h * 0.7, 0.008], 0.001);
    k.box("main", [0, 0, 0], [0.012, h * 0.7, d * 0.94], 0.001);
    for (const s of [-1, 1]) k.at([s * w * 0.27, h * 0.84 - 0.021, 0], () => k.box("accent", [0, -0.006, 0], [w * 0.66, 0.014, d + 0.03], 0.002), { rz: -s * 29 });
    // Фасад с окнами распахивается двумя створками.
    for (const s of [-1, 1]) k.moves({ kind: "turn", axis: "y", angle: s * 118 }, [(s * w) / 2, 0.012, d / 2 + 0.002], () => {
      const half = w / 2 - 0.002;
      k.box("accent2", [(-s * half) / 2, 0, 0.003], [half, h * 0.68, 0.007], 0.001);
      for (const y of [0.1, 0.44]) for (const x of [0.28, 0.72]) { k.box("main", [-s * half * x, h * y, 0.007], [half * 0.28, h * 0.17, 0.003], 0.0008); k.box("pipeblue", [-s * half * x, h * y + 0.006, 0.0085],
        [half * 0.28 - 0.012, h * 0.17 - 0.012, 0.002], 0); }
    });
    if (p.chimney !== false) { k.box("pipered", [w * 0.28, h * 0.72, -d * 0.2], [w * 0.09, h * 0.24, d * 0.16], 0.002); k.box("main", [w * 0.28, h * 0.95, -d * 0.2], [w * 0.11, 0.012, d * 0.2], 0.002); }
    if (p.lights) { for (const x of [-1, 1]) for (const y of [h * 0.35 - 0.006, h * 0.7 - 0.006]) k.ball("glow", [x * w * 0.25, y, 0], 0.008, { sides: 14 }); k.light([0, h * 0.4, d * 0.3], { power: 60, kelvin: 2700 }); }
    // Комнаты: внизу столовая и гостиная, наверху спальня и ванная.
    const [low, up] = [0.012, h * 0.35 + 0.012];
    k.box("legs", [-w * 0.25, low + 0.05, 0], [w * 0.2, 0.006, d * 0.4], 0.002);
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("legs", [-w * 0.25 + x * w * 0.085, low, z * d * 0.16], 0.003, 0.051, { sides: 10 });
    for (const x of [-1, 1]) for (const [y, tall, thick] of [[low, 0.03, 0.036], [low + 0.029, 0.034, 0.006]]) k.box("pipered", [-w * 0.25 + x * (w * 0.15 + (thick < 0.01 ? 0.015 : 0)), y, 0], [thick, tall,
      0.036], 0.002);
    k.box("pipeblue", [w * 0.25, low, -d * 0.2], [w * 0.3, 0.03, d * 0.26], 0.006);
    k.box("pipeblue", [w * 0.25, low + 0.02, -d * 0.31], [w * 0.3, 0.045, 0.018], 0.005);
    k.box("bloom", [-w * 0.27, up, 0], [w * 0.2, 0.034, d * 0.6], 0.006);
    k.box("paper", [-w * 0.27, up + 0.032, -d * 0.2], [w * 0.15, 0.012, d * 0.14], 0.005);
    k.lathe("ceramic", [w * 0.24, up, 0], [[0, 0], [0.03, 0], [0.046, 0.036], [0.042, 0.036], [0.026, 0.006], [0, 0.005]], { sides: 32, sz: 0.62 });
  },
  blocksbin(k, { w, h, d }, p) {
    bin(k, "main", [0, 0, 0], [w, h, d], 0.012);
    // Шарики лежат плотным слоем и касаются друг друга и бортов.
    const [nx, nz] = [w, d].map((size) => Math.max(1, Math.round((size - 0.024) / 0.074)));
    if (p.foam) k.box("accent", [0, h - 0.02, 0], [w + 0.02, 0.03, d + 0.02], 0.014, { steps: 4 });
    const [sx, sz] = [(w - 0.024) / nx, (d - 0.024) / nz];
    for (let i = 0; i < nx * nz; i++) k.ball(PAINT[(i * 5 + Math.floor(i / nx) * 2) % 6], [-w / 2 + 0.012 + sx * ((i % nx) + 0.5), h * 0.82 + ((i * 7) % 3) * 0.003,
      -d / 2 + 0.012 + sz * (Math.floor(i / nx) + 0.5)], [sx / 2 +
      0.001, 0.036, sz / 2 + 0.001], { sides: 14, rows: 9 });
  },
  chess(k, { w, d }, p) {
    k.box("legs", [0, 0, 0], [w, 0.022, d], 0.003);
    const c = Math.min(w, d) * 0.112;
    for (let i = 0; i < 64; i++) {
      const [x, z] = [((i % 8) - 3.5) * c, (Math.floor(i / 8) - 3.5) * c];
      k.box((i + Math.floor(i / 8)) % 2 ? "bark" : "lid", [x, 0.0215, z], [c, 0.0012, c], 0);
      const row = Math.floor(i / 8);
      if (row > 1 && row < 6) continue;
      if (p.pieces === "none") continue;
      k.at([x, 0.0227, z], () => piece(k, row < 2 ? "dark" : "ivory", row === 1 || row === 6 ? "p" : "rnbqkbnr"[i % 8], c, row < 2 ? 1 : -1));
    }
  },
  easelart(k, { w, h, d }, p) {
    for (const s of [-1, 1]) k.tube("legs", [[s * w * 0.4, 0, d * 0.4], [s * 0.04, h, 0]], 0.012);
    k.tube("legs", [[0, 0, -d / 2], [0, h * 0.94, 0]], 0.012);
    k.box("legs", [0, h * 0.4, d * 0.27], [w * 0.8, 0.024, 0.04], 0.003);
    k.at([0, h * 0.41, d * 0.25], () => {
      k.box("canvas", [0, 0, 0], [w * 0.78, h * 0.42, 0.02], 0.002);
      const [cw, ch] = [w * 0.78, h * 0.42];
      if (p.art !== "blank") {
        k.box(p.art === "abstract" ? "ivory" : "uisky", [0, 0, 0.0101], [cw * 0.96, ch * 0.96, 0.0004], 0);
        if (p.art === "abstract") for (let i = 0; i < 7; i++) k.cyl(PAINT[i % 6], [Math.sin(i * 2.1) * cw * 0.3, ch * (0.5 + 0.3 * Math.cos(i * 1.3)), 0.0105 + i * 0.0003], cw * (0.06 + (i % 3) * 0.045), 0.0003,
          { turn: [90, 0, 0], sides: 40 });
        else { k.cyl("wax", [cw * 0.2, ch * 0.72, 0.0105], cw * 0.08, 0.0003, { turn: [90, 0, 0], sides: 32 }); for (const [q, slot] of ["accent2", "stem", "leaf"].entries()) k.plate(slot, [0, ch * 0.02,
          0.0108 + q * 0.0004], [[-cw * 0.48, 0], ...Array.from({ length: 15 }, (_, t) => [-cw * 0.48 + (cw * 0.96 * t) / 14, ch * (0.5 - q * 0.15 + 0.07 * Math.sin(t * (0.5 + q * 0.2) + q * 2))]), [cw * 0.48,
            0]], 0.0003); }
      }
      if (p.palette !== false) k.at([-w * 0.2, -0.004, 0.05], () => { k.slab("legs", [0, 0, 0], ellipse(0.1, 0.07, 40), 0.005, { r: 0.002 }); for (let i = 0; i < 6; i++) k.ball(PAINT[i],
        [Math.cos(i * 0.8 + 0.4) * 0.07, 0.006, Math.sin(i * 0.8 + 0.4) * 0.045], [0.011, 0.004, 0.01], { sides: 14 }); }, { rx: 14 });
    }, { rx: -13 });
  },

  birdcage(k, { w, h }, p) {
    k.tube("metal", [[-w * 0.31, h * 0.9, 0], [w * 0.31, h * 0.9, 0]], 0.0016, { sides: 6 });
    k.cyl("legs", [0, 0, 0], w / 2, 0.04, { sides: 56 });
    for (let i = 0; i < 28; i++) k.at([0, 0, 0], () => k.curve("metal", [[w * 0.48, 0.03, 0], [w * 0.48, h * 0.6, 0], [w * 0.36, h * 0.86, 0], [0, h * 0.96, 0]], 0.0016, { sides: 6 }), { ry: (i * 360) / 28 });
    for (const y of [0.3, 0.6]) k.tube("metal", ellipse(w * 0.48, w * 0.48, 56).map(([x, z]) => [x, h * y, z]), 0.0025, { closed: true });
    k.tube("legs", [[-w * 0.48, h * 0.4, 0], [w * 0.48, h * 0.4, 0]], 0.006);
    // Попугай: корпус, голова, клюв, глаза, крылья и хвост.
    if (p.bird !== "none") for (const [i, x] of (p.bird === "pair" ? [-0.06, 0.07] : [0]).entries()) k.at([x, h * 0.4 + 0.006, 0], () => {
      const [body, face] = [["leaf", "wax"], ["pipeblue", "ceramic"]][i];
      k.at([0, 0.045, 0], () => { k.ball(body, [0, 0, 0], [0.022, 0.042, 0.024], { sides: 28 }); for (const s of [-1, 1]) k.ball(body, [s * 0.019, 0.002, -0.006], [0.007, 0.034, 0.018], {
        sides: 20 }); k.box(body, [0, -0.105, -0.006], [0.014, 0.08, 0.005], 0.002, { turn: [14, 0, 0] }); }, { rx: -16 });
      k.ball(face, [0, 0.092, 0.01], 0.018, { sides: 24 }); k.lathe("uiamber", [0, 0.09, 0.026], [[0.006, 0], [0.004, 0.006], [0, 0.011]], { sides: 14, turn: [130, 0, 0] });
      for (const s of [-1, 1]) k.ball("black", [s * 0.0135, 0.096, 0.02], 0.0026, { sides: 10 });
    });
    k.tube("legs", [[-w * 0.3, h * 0.62, -w * 0.38], [-w * 0.3, h * 0.62, w * 0.38]], 0.005); k.curve("metal", [[-0.03, h * 0.92, 0], [-0.034, h * 0.7, 0], [0.034, h * 0.7, 0], [0.03, h * 0.92, 0]], 0.0016, {
      sides: 6 });
    for (const [s, slot] of [[-1, "clearware"], [1, "accent"]]) k.lathe(slot, [s * w * 0.2, 0.042, w * 0.34], [[0, 0.002], [0.026, 0.002], [0.03, 0.036]], { sides: 24 });
    k.tube("metal", ellipse(0.022, 0.022, 24).map(([a, b]) => [a, h * 0.965 + b, 0]), 0.003, { closed: true, sides: 8 });
  },
};
