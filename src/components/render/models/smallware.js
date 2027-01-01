/** Мелкие вещи: посуда, кухонные принадлежности, ванная, рабочий стол, прихожая, инструменты, детское. */
import { bin, bottle, wireBasket } from "./carcass.js";
import { ellipse, roundedRect } from "../geometry.js";
import { PASTIMES, PAINT } from "./pastimes.js";

const cup = (k, slot, [x, y, z], r = 0.036, h = 0.085) => {
  k.lathe(slot, [x, y, z], [[0, 0], [r * 0.8, 0], [r, 0.01], [r, h], [r * 0.92, h], [r * 0.88, 0.012], [0, 0.01]], { sides: 32 });
  k.curve(slot, [[x + r * 0.95, y + h * 0.78, z], [x + r * 1.75, y + h * 0.7, z], [x + r * 1.7, y + h * 0.35, z], [x + r * 0.95, y + h * 0.25, z]], 0.0042);
};
const plateOf = (k, slot, [x, y, z], r) => k.lathe(slot, [x, y, z], [[0, 0], [r * 0.6, 0], [r, r * 0.13], [r * 0.985, r * 0.155], [r * 0.58, 0.005], [0, 0.004]], { sides: 48 });

/** Рукоять ножа с заклёпками: начало — у клинка, смотрит вверх. */
const handle = (k, tall, wide = 0.022) => {
  k.box("dark", [0, 0, 0], [0.016, tall, wide], 0.006, { steps: 3 });
  k.box("steel", [0, -0.006, 0], [0.0165, 0.01, wide * 0.9], 0.002);
  for (const q of [0.25, 0.5, 0.75]) k.cyl("steel", [-0.0083, tall * q, 0], 0.0026, 0.0166, { turn: [0, 0, -90], sides: 12 });
};
/** Игрушка висит на ближайшей лапе ёлки: j — ярус, a — желаемый угол, far — доля длины ветки. */
function hung(h, r, j, y, a, far, up = -0.02) {
  const n = Math.round(14 + r * 46);
  const i = ((Math.round(((a * 180) / Math.PI - j * 11) / (360 / n)) % n) + n) % n;
  const turn = -((i * 360) / n + j * 11) * (Math.PI / 180);
  const drop = (((i * 5) % 9) + 10) * (Math.PI / 180);
  return [Math.cos(turn) * r * far * Math.cos(drop), y + h * 0.05 - r * far * Math.sin(drop) + up, Math.sin(turn) * r * far * Math.cos(drop)];
}
const THINGS = {
  ...PASTIMES,
  knives(k, { w, h, d }, p) {
    const n = p.n ?? 6;
    const block = (lean) => {
      if (p.form === "round") k.cyl("main", [0, 0, 0], Math.min(w, d) * 0.48, h * 0.6, { sides: 48, bevel: 0.006 });
      else k.box("main", [0, 0, 0], [w, h * 0.62, d * (lean ? 0.62 : 0.8)], 0.008, { grain: "y" });
      for (let i = 0; i < n; i++) {
        const row = i % 2;
        const cols = Math.ceil((n - row) / 2);
        const x = -w * 0.3 + (w * 0.6 * (Math.floor(i / 2) + 0.5)) / cols;
        const z = (row ? -1 : 1) * d * 0.15;
        const top = h * (p.form === "round" ? 0.6 : 0.62);
        k.box("black", [x, top - 0.0004, z], [0.005, 0.0012, 0.032], 0);
        k.moves({ kind: "slide", shift: [0, h * 0.5, 0], group: `knife${i}` }, [x, top + 0.006, z], () => {
          handle(k, h * (0.36 - (i % 3) * 0.05));
          k.box("steel", [0, -h * 0.5, 0], [0.0018, h * 0.5, 0.026 - (i % 3) * 0.004], 0.0005);
        });
      }
      if (p.scissors) k.at([p.form === "round" ? Math.min(w, d) * 0.34 : w * 0.34, h * (p.form === "round" ? 0.6 : 0.62), 0], () => { for (const s of [-1, 1]) k.tube("dark", ellipse(0.012, 0.018, 24).map(([a,
        b]) => [0, b + 0.024, a + s * 0.013]), 0.003, { closed: true, sides: 8 }); });
    };
    if ((p.form ?? "slant") === "slant") {
      k.box("main", [0, 0, 0], [w, 0.014, d], 0.004, { grain: "x" });
      k.at([0, 0.012, d * 0.1], () => block(true), { rx: -14 });
    } else block(false);
  },
  knifebar(k, { w, h, d }, p) {
    const n = p.n ?? 5;
    k.box("main", [0, h * 0.6, 0], [w, 0.045, d * 0.6], 0.003, { grain: "x" });
    k.box("steel", [0, h * 0.6 + 0.015, d * 0.3], [w - 0.012, 0.015, 0.0012], 0);
    for (let i = 0; i < n; i++) {
      const x = -w * 0.42 + (w * 0.84 * (i + 0.5)) / n;
      const [wide, tall] = [0.034 - (i % 4) * 0.005, h * (0.36 - (i % 3) * 0.04)];
      // Клинок сужается к острию: обух прямой, лезвие идёт дугой.
      k.plate("steel", [x, h * 0.55, d * 0.31 + 0.0006], [[-wide / 2, 0], [wide / 2, 0], [wide / 2, tall * 0.55], [wide * 0.3, tall * 0.85], [-wide / 2, tall]], 0.0018, { r: 0.0004 });
      k.at([x, h * 0.55 - h * 0.32, d * 0.31 + 0.002], () => handle(k, h * 0.32), { ry: 90 });
    }
  },
  board(k, { w, h, d }, p) {
    const form = p.form ?? "handle";
    const r = Math.min(w, h) * (form === "round" ? 0.5 : 0.06);
    const outline = form === "round" ? ellipse(w / 2, h / 2, 72) : roundedRect(w, form === "handle" ? h * 0.8 : h, r);
    const mid = form === "handle" ? h * 0.4 : h / 2;
    k.at([0, 0, -d / 2], () => {
      k.slab("main", [0, mid, 0], outline, d, { turn: [90, 0, 0], r: Math.min(0.004, d * 0.25) });
      if (form === "handle") {
        k.box("main", [0, h * 0.79, d / 2], [w * 0.2, h * 0.21, d], Math.min(0.005, d * 0.3), { steps: 3, grain: "y" });
        k.cyl("dark", [0, h * 0.94, -0.0003], 0.008, d + 0.0006, { turn: [90, 0, 0], sides: 24 });
      }
      if (p.groove) k.tube("dark", (form === "round" ? ellipse(w * 0.44, h * 0.44, 72) : roundedRect(w - 0.04, (form === "handle" ? h * 0.8 : h) - 0.04, r)).map(([a, b]) => [a, mid + b, d]), 0.0016, {
        closed: true, sides: 6 });
      if (p.juice) k.box("steel", [0, 0.02, d], [w * 0.5, 0.004, 0.001], 0);
    });
  },
  boards(k, { w, h, d }, p) {
    const n = p.n ?? 4;
    k.box("main", [0, 0, 0], [w, 0.03, d], 0.004);
    for (let i = 0; i < n; i++) k.moves({ kind: "slide", shift: [0, h * 0.7, 0], group: `board${i}` }, [0, 0.03, -d * 0.36 + (d * 0.72 * (i + 0.5)) / n], () => {
      const [bw, bh] = [w * (0.94 - i * 0.05), h * (0.96 - i * 0.08) - 0.03];
      k.box(["main", "accent2", "accent", "legs", "plate", "base"][i], [0, 0, 0], [bw, bh, Math.min(0.012, (d * 0.6) / n)], 0.004, { grain: "y" });
      k.box("dark", [bw * 0.3, bh - 0.03, 0], [0.05, 0.012, Math.min(0.012, (d * 0.6) / n) + 0.0008], 0.0004);
    });
  },
  spices(k, { w, h, d }, p) {
    const n = p.n ?? Math.max(3, Math.floor(w / 0.055));
    const rows = p.rows ?? Math.max(1, Math.round(h / 0.13));
    const fit = Math.min(1, h / rows / 0.105);
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.006), 0, 0], [0.012, h, d], 0.002);
    for (let j = 0; j < rows; j++) {
      k.box("main", [0, (h * j) / rows, 0], [w - 0.024, 0.01, d], 0.001, { grain: "x" });
      k.tube("metal", [[-w / 2 + 0.01, (h * j) / rows + 0.04, d / 2 - 0.004], [w / 2 - 0.01, (h * j) / rows + 0.04, d / 2 - 0.004]], 0.0025);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.034 + ((w - 0.068) * i) / (n - 1);
        k.at([x, (h * j) / rows + 0.011, 0], () => {
          k.cyl(PAINT[(i + j) % 6], [0, 0.001, 0], 0.018, 0.028 + ((i * 7 + j * 3) % 5) * 0.007, { sides: 20 });
          k.cyl("clearware", [0, 0, 0], 0.021, 0.07, { sides: 20 });
          k.cyl("accent", [0, 0.069, 0], 0.0215, 0.014, { sides: 28, bevel: 0.0015 });
          if (p.labels !== false) k.cyl("paper", [0, 0.022, 0], 0.0213, 0.022, { sides: 20 });
        }, { s: fit });
      }
    }
  },
  bread(k, { w, h, d }, p) {
    k.box("main", [0, 0, 0], [w, 0.016, d], 0.004, { grain: "x" });
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.007), 0, 0], [0.014, h * 0.9, d], 0.003);
    k.box("main", [0, 0, -d / 2 + 0.007], [w, h * 0.9, 0.014], 0.003, { grain: "x" });
    k.box("main", [0, h * 0.88, -d * 0.1], [w, 0.016, d * 0.8], 0.004, { grain: "x" });
    k.moves({ kind: "turn", axis: "x", angle: 95 }, [0, 0.016, d / 2 - 0.008], () => {
      k.box("main", [0, 0, 0], [w - 0.004, h * 0.86, 0.014], 0.003, { grain: "x" });
      if (p.knob === "bar") k.pipe("metal", [[-0.06, h * 0.7, 0.006], [-0.06, h * 0.7, 0.03], [0.06, h * 0.7, 0.03], [0.06, h * 0.7, 0.006]], 0.005, 0.01); else k.ball("metal", [0, h * 0.7, 0.018], 0.011);
      if (p.glass) k.box("glass", [0, h * 0.16, 0.0072], [w * 0.7, h * 0.4, 0.002], 0);
    });
    k.inside(() => k.ball("lid", [0, 0.07, 0], [w * 0.34, 0.06, d * 0.3]));
  },
  jars(k, { w, h, d }, p) {
    const n = p.n ?? Math.max(2, Math.round(w / (d * 1.05)));
    for (let i = 0; i < n; i++) {
      const [r, tall] = [Math.min(d * 0.46, w / n / 2.05), h * (p.even ? 1 : 1 - (i % 4) * 0.16)];
      const x = -w / 2 + r + ((w - 2 * r) * i) / Math.max(1, n - 1);
      k.lathe("clearware", [x, 0, 0], [[0, 0], [r, 0], [r, tall * 0.84], [r * 0.9, tall * 0.88]], { sides: 36 });
      k.cyl(PAINT[(i * 2 + 3) % 6], [x, 0.004, 0], r * 0.93, tall * (0.6 - (i % 4) * 0.08), { sides: 32 });
      if (p.labels) k.box("paper", [x, tall * 0.3, r * 1.001], [r * 0.9, tall * 0.18, 0.0012], 0);
      k.moves({ kind: "slide", shift: [0, 0.08, 0] }, [x, tall * 0.86, 0], () => k.cyl("main", [0, 0, 0], r * 0.96, tall * 0.13, { bevel: 0.004, sides: 36 }));
    }
  },
  fruit(k, { w, h, d }, p) {
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.22, 0], [w * 0.4, h * 0.3], [w * 0.5, h * 0.62], [w * 0.485, h * 0.62], [w * 0.38, h * 0.32], [0, 0.012]], { sides: 56, sz: d / w });
    // Нижний слой лежит на дне и стенках, три плода — сверху.
    const spots = [[0, 0, 0.045], ...ellipse(w * 0.215, w * 0.215, 5).map(([x, z]) => [x, z, 0.06]), ...ellipse(w * 0.12, w * 0.12, 3).map(([x, z]) => [x, z, 0.108])];
    const kinds = { mixed: ["pipered", "leaf", "uiamber", "bloom"], apples: ["pipered", "leaf"], citrus: ["uiamber", "wax"], none: [] }[p.fill ?? "mixed"];
    if (kinds.length) spots.forEach(([x, z, y], i) => k.at([x, y, (z * d) / w], () => {
      // Яблоко с ямкой и черешком: у шара её нет, поэтому профиль свой.
      k.lathe(kinds[i % kinds.length], [0, -0.034, 0], [[0, 0.004], [0.012, 0], [0.03, 0.014], [0.037, 0.036], [0.031, 0.058], [0.014, 0.067], [0.004, 0.06], [0, 0.058]], { sides: 28, smooth: 3 });
      k.curve("bark", [[0, 0.024, 0], [0.001, 0.033, 0], [0.005, 0.042, 0]], 0.0013, { sides: 6 });
    }, { rx: (i * 47) % 40 - 20, rz: (i * 31) % 40 - 20 }));
  },
  tableset(k, { w, d }, p) {
    const n = p.n ?? Math.max(1, Math.round(w / 0.5));
    for (let i = 0; i < n; i++) k.at([-w / 2 + (w * (i + 0.5)) / n, 0, 0], () => {
      if (p.mat !== "none") {
        if (p.mat === "round") k.cyl("accent", [0, 0, 0], Math.min(0.19, d / 2), 0.002, { sides: 64 });
        else k.box("accent", [0, 0, 0], [Math.min(0.42, w / n - 0.02), 0.002, d], 0.0005);
      }
      plateOf(k, "main", [0, 0.002, 0], 0.135);
      if (p.deep) k.lathe("main", [0, 0.0062, 0], [[0, 0], [0.05, 0], [0.09, 0.03], [0.105, 0.036], [0.104, 0.038], [0.086, 0.033], [0.048, 0.004], [0, 0.004]], { sides: 48 });
      else plateOf(k, "main", [0, 0.0062, 0], 0.1);
      if (p.napkin !== false) k.box("accent2", [0, p.deep ? 0.012 : 0.0105, 0], [0.05, 0.004, 0.15], 0.0015);
      // Вилка: черенок, шейка и четыре зубца; нож с лезвием; ложка с чашей.
      k.at([-0.165, 0.003, 0], () => {
        k.box("metal", [0, 0, 0.03], [0.008, 0.0022, 0.12], 0.001); k.box("metal", [0, 0, -0.04], [0.019, 0.0018, 0.024], 0.0008);
        for (let t = 0; t < 4; t++) k.box("metal", [-0.0078 + t * 0.0052, 0, -0.07], [0.0024, 0.0016, 0.042], 0.0006);
      });
      k.at([0.16, 0.003, 0], () => { k.box("metal", [0, 0, 0.05], [0.011, 0.0035, 0.09], 0.0015); k.box("metal", [0.001, 0, -0.045], [0.017, 0.0016, 0.105], 0.0007); });
      k.at([0.185, 0.003, 0], () => { k.box("metal", [0, 0, 0.03], [0.007, 0.0022, 0.12], 0.001); k.ball("metal", [0, 0.002, -0.055], [0.017, 0.0034, 0.026], { sides: 24 }); });
      const glass = p.glass ?? "wine";
      if (glass === "wine") k.lathe("clearware", [0.13, 0.002, -d * 0.36], [[0, 0], [0.034, 0.001], [0.006, 0.006], [0.0035, 0.02], [0.0035, 0.085], [0.022, 0.1], [0.039, 0.13], [0.036, 0.165], [0.03, 0.2]], {
        sides: 32 });
      if (glass === "tumbler") k.lathe("clearware", [0.13, 0.002, -d * 0.36], [[0, 0.004], [0.03, 0.004], [0.032, 0], [0.037, 0.095]], { sides: 32 });
      if (glass === "both") { k.lathe("clearware", [0.09, 0.002, -d * 0.38], [[0, 0], [0.034, 0.001], [0.006, 0.006], [0.0035, 0.085], [0.022, 0.1], [0.039, 0.13], [0.03, 0.2]], {
        sides: 32 }); k.lathe("clearware", [0.175, 0.002, -d * 0.34], [[0, 0.004], [0.028, 0.004], [0.034, 0.09]], { sides: 32 }); }
    });
  },
  teaset(k, { w, h, d }, p) {
    if (p.tray !== false) {
      k.box("legs", [0, 0, 0], [w, 0.01, d], 0.004, { steps: 3, grain: "x" });
      for (const s of [-1, 1]) { k.box("legs", [s * (w / 2 - 0.004), 0.008, 0], [0.008, 0.014, d], 0.003); k.box("legs", [0, 0.008, s * (d / 2 - 0.004)], [w, 0.014, 0.008], 0.003, { grain: "x" }); }
    }
    k.lathe("main", [-w * 0.2, 0.014, 0], [[0, 0], [0.04, 0], [0.07, h * 0.3], [0.06, h * 0.62], [0.03, h * 0.72]], { sides: 44 });
    k.moves({ kind: "slide", shift: [0, 0.06, 0] }, [-w * 0.2, 0.014 + h * 0.7, 0], () => k.lathe("main", [0, 0, 0], [[0, 0], [0.034, 0], [0.02, 0.014], [0.008, 0.02], [0.01, 0.034], [0, 0.036]], { sides: 32 }));
    k.curve("main", [[-w * 0.2 + 0.06, h * 0.3, 0], [-w * 0.2 + 0.1, h * 0.44, 0], [-w * 0.2 + 0.12, h * 0.66, 0]], (t) => 0.011 - 0.005 * t);
    k.curve("main", [[-w * 0.2 - 0.06, h * 0.6, 0], [-w * 0.2 - 0.11, h * 0.56, 0], [-w * 0.2 - 0.1, h * 0.3, 0], [-w * 0.2 - 0.066, h * 0.24, 0]], 0.0055);
    const n = p.n ?? 2;
    for (let i = 0; i < n; i++) {
      const [x, z] = [w * (n > 2 ? 0.16 + 0.2 * Math.floor(i / 2) : 0.26), n === 1 ? 0 : (i % 2 ? 1 : -1) * d * 0.24];
      const r = n > 2 ? 0.027 : 0.034;
      plateOf(k, "main", [x, 0.011, z], r * 1.75); cup(k, "main", [x, 0.0155, z], r, 0.056); k.cyl("bark", [x, 0.058, z], r * 0.93, 0.0008, { sides: 28 });
    }
  },
  mugs(k, { w, h }, p) {
    const n = p.n ?? 6;
    k.cyl("main", [0, 0, 0], w * 0.32, 0.014, { sides: 48 });
    k.cyl("main", [0, 0.01, 0], 0.009, h - 0.02);
    for (let i = 0; i < n; i++) k.at([0, h * (0.5 + 0.28 * (i % 2)), 0], () => {
      k.tube("main", [[0, 0, 0], [0.034, 0.012, 0]], 0.005);
      k.at([0.088, -0.045, 0], () => cup(k, p.plain ? "accent" : PAINT[i % 6], [0, 0, 0], 0.034, 0.075), { ry: 180 });
    }, { ry: (i * 360) / n });
  },
  dishrack(k, { w, h, d }, p) {
    bin(k, "plate", [0, 0, 0], [w, 0.025, d]);
    wireBasket(k, "main", [0, 0.03, 0], [w * 0.96, h * 0.3, d * 0.92], 0.04);
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("main", [x * w * 0.46, 0.003, z * d * 0.44], 0.005, 0.028, { sides: 12 });
    k.tube("main", [[-w * 0.48, 0.03, 0], [w * 0.48, 0.03, 0]], 0.004, { sides: 8 });
    for (let i = 0; i < Math.min(p.n ?? 7, Math.floor((w * 0.6) / 0.03)); i++) k.lathe("ceramic", [-w * 0.36 + i * Math.min(0.045, (w * 0.62) / (p.n ?? 7)), 0.143, 0], [[0, 0], [0.07, 0], [0.115, 0.014], [0.07,
      0.005], [0, 0.004]], { sides: 32, turn: [0, 0, 78] });
    if (p.glasses !== false) for (let i = 0; i < 3; i++) k.lathe("clearware", [w * 0.34, 0.0325, -d * 0.28 + i * d * 0.26], [[0.033, 0], [0.033, 0.1], [0, 0.102]], { sides: 24 });
    if (p.caddy) { k.at([-w * 0.42, 0.034, d * 0.36], () => { bin(k, "plate", [0, 0, 0], [0.06, 0.1, 0.06], 0.003); for (let i = 0; i < 5; i++) k.box("steel", [(i - 2) * 0.009, 0.004, ((i % 3) - 1) * 0.012],
      [0.009, 0.17 + (i % 2) * 0.02, 0.002], 0.0008); }); }
  },
  scalesk(k, { w, h, d }, p) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("dark", [x * w * 0.4, 0, z * d * 0.4], 0.009, 0.005, { sides: 20 });
    if (p.round) k.cyl("main", [0, 0.004, 0], Math.min(w, d) / 2, h - 0.004, { sides: 72, bevel: 0.003 });
    else k.box("main", [0, 0.004, 0], [w, h - 0.004, d], 0.006, { steps: 3 });
    k.box("screen", [0, h, d * 0.36], [w * 0.36, 0.0008, d * 0.12], 0);
    for (const s of [-1, 1]) k.cyl("print", [s * w * 0.3, h, d * 0.36], 0.007, 0.0006, { sides: 24 });
    if (p.bowl) k.lathe("steel", [0, h, -d * 0.08], [[0, 0], [w * 0.2, 0], [w * 0.42, 0.06], [w * 0.44, 0.08], [w * 0.425, 0.08], [w * 0.19, 0.004], [0, 0.004]], { sides: 56 });
  },
  pan(k, { w, h, d }, p) {
    const r = d * 0.5;
    const x = -w / 2 + r;
    k.lathe("main", [x, 0, 0], [[0, 0], [r * 0.82, 0], [r, h * 0.9], [r * 1.02, h], [r * 0.97, h], [r * 0.8, 0.005], [0, 0.005]], { sides: 72 });
    k.lathe("dark", [x, 0.0002, 0], [[0, 0.005], [r * 0.79, 0.005]], { sides: 56 });
    k.at([x + r * 0.95, h * 0.8, 0], () => {
      k.box("steel", [0.02, 0, 0], [0.05, 0.008, 0.022], 0.003);
      for (const z of [-0.006, 0.006]) k.cyl("steel", [-0.004, 0.004, z], 0.0028, 0.004, { sides: 10 });
      k.box("legs", [0.035 + (w - 2 * r - 0.04) / 2, -0.004, 0], [Math.max(0.05, w - 2 * r - 0.04), 0.018, 0.026], 0.008, { steps: 5 });
    }, { rz: 6 });
    if (p.lid) k.moves({ kind: "slide", shift: [-0.1, 0.12, 0] }, [x, h, 0], () => {
      k.lathe("glass", [0, 0, 0], [[r, 0], [r * 0.7, h * 0.28], [0, h * 0.42]], { sides: 64 }); k.tube("steel", ellipse(r, r, 72).map(([a, b]) => [a, 0.001, b]), 0.0028, { closed: true,
        sides: 8 }); k.lathe("legs", [0, h * 0.4, 0], [[0, 0], [0.01, 0], [0.01, 0.012], [0.02, 0.018], [0.018, 0.028], [0, 0.03]], { sides: 32 });
    });
    if (p.food === "eggs") for (const [ex, ez] of [[-0.3, 0.15], [0.25, -0.2]]) k.at([x + ex * r, 0.0056, ez * r], () => { k.sheet("ceramic", [0, 0, 0], (u, v) => {
      const a = v * Math.PI * 2; const q = u * r * 0.32 * (1 + 0.14 * Math.sin(a * 3)); return [Math.cos(a) * q, 0.004 * (1 - u ** 3), -Math.sin(a) * q]; }, 6, 40, [0.1, 0.1]); k.ball("uiamber", [0, 0.003, 0],
        [0.018, 0.009, 0.018], { sides: 24 }); });
  },
  pot(k, { w, h }, p) {
    const r = w * 0.4;
    k.lathe("main", [0, 0, 0], [[0, 0], [r, 0], [r * 1.02, 0.005], [r * 1.02, h * 0.74], [r * 0.98, h * 0.74], [r * 0.97, 0.008], [0, 0.006]], { sides: 56 });
    if (p.handles === "long") { k.box("dark", [r + w * 0.2, h * 0.6, 0], [w * 0.4, 0.016, 0.026], 0.007, { steps: 4 }); k.box("steel", [r + 0.01, h * 0.6, 0], [0.03, 0.01, 0.02],
      0.003); } else for (const s of [-1, 1]) k.pipe("metal", [[s * r, h * 0.6, -0.04], [s * w * 0.5, h * 0.6, -0.04], [s * w * 0.5, h * 0.6, 0.04], [s * r, h * 0.6, 0.04]], 0.006, 0.014);
    k.inside(() => k.cyl("uiamber", [0, h * 0.5, 0], r * 0.965, 0.001, { sides: 48 }));
    if (p.lid !== "none") k.moves({ kind: "slide", shift: [0.12, 0.14, 0] }, [0, h * 0.74, 0], () => k.lathe(p.lid === "glass" ? "glass" : "main", [0, 0, 0], [[r * 1.03, 0], [r * 0.7, h * 0.1], [0.016,
      h * 0.14], [0.012, h * 0.2], [0.02, h * 0.25], [0,
      h * 0.26]], { sides: 56 }));
  },
  paperroll(k, { w, h, d }, p) {
    const roll = (r, tall) => { k.lathe("paper", [0, 0, 0], [[0.02, 0], [r, 0], [r, tall], [0.02, tall], [0.02, 0]], { sides: 64 }); k.lathe("cardboard", [0, -0.0005, 0], [[0.0185, 0], [0.0205, 0], [0.0205,
      tall + 0.001], [0.0185, tall + 0.001], [0.0185, 0]], { sides: 32 });
      for (let i = 1; i < 4; i++) k.tube("sheet", ellipse(0.02 + ((r - 0.02) * i) / 4, 0.02 + ((r - 0.02) * i) / 4, 48).map(([a, b]) => [a, tall, b]), 0.0004, { closed: true, sides: 4 });
      k.sheet("paper", [r - 0.0006, 0, 0], (u, v) => [0.0012 + 0.006 * v * v, u * tall, v * 0.07], 3, 10, [tall, 0.07]); };
    if (p.wall) {
      // Настенный: планка у стены, рулон висит на поперечном стержне.
      k.box("metal", [0, h * 0.86, -d / 2 + 0.003], [w, 0.03, 0.006], 0.002);
      for (const s of [-1, 1]) k.pipe("metal", [[s * (w / 2 - 0.006), h * 0.87, -d / 2 + 0.004], [s * (w / 2 - 0.006), h * 0.87, 0], [s * (w / 2 - 0.006), h * 0.5, 0]], 0.004, 0.012);
      k.tube("metal", [[-w / 2 + 0.006, h * 0.5, 0], [w / 2 - 0.006, h * 0.5, 0]], 0.0045);
      return k.at([w / 2 - 0.02, h * 0.5, 0], () => roll(Math.min(d, h) * 0.42, w - 0.04), { rz: 90 });
    }
    k.cyl("metal", [0, 0, 0], w * 0.5, 0.01, { sides: 56, bevel: 0.003 });
    k.cyl("metal", [0, 0.008, 0], 0.007, h - 0.02);
    k.ball("metal", [0, h - 0.01, 0], 0.011, { sides: 24 });
    if (p.arm) k.pipe("metal", [[w * 0.46, 0.008, 0], [w * 0.46, h * 0.7, 0], [w * 0.43, h * 0.74, 0]], 0.003, 0.01);
    return k.at([0, 0.012, 0], () => roll(w * 0.42, h * 0.8));
  },
  winerack(k, { w, h, d }, p) {
    const [nx, ny] = [p.n ?? Math.max(1, Math.round(w / 0.11)), p.rows ?? Math.max(1, Math.round(h / 0.11))];
    const [cw, ch] = [w / nx, h / ny];
    const form = p.form ?? "rings";
    const r = Math.min(0.037, Math.min(cw, ch) * 0.42);
    if (form === "grid") {
      for (let i = 0; i <= nx; i++) k.box("main", [-w / 2 + cw * i + (i === 0 ? 0.006 : i === nx ? -0.006 : 0), 0, 0], [0.012, h, d * 0.92], 0.002, { grain: "y" });
      for (let j = 0; j <= ny; j++) k.box("main", [0, Math.min(h - 0.012, ch * j), 0], [w - 0.004, 0.012, d * 0.9], 0.002, { grain: "x" });
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const [x, y] = [-w / 2 + cw * (i + 0.5), ch * (j + 0.5)];
      if (form === "rings") for (const z of [-0.36, 0.36]) k.tube("main", ellipse(cw / 2, ch / 2, 28).map(([a, b]) => [x + a, y + b, z * d]), 0.004, { closed: true, sides: 8 });
      if (form === "waves") for (const z of [-0.3, 0.3]) k.tube("main", Array.from({ length: 9 }, (_, q) => [x - cw / 2 + (cw * q) / 8, y - ch / 2 + 0.006 + ch * 0.3 * (q / 4 - 1) ** 2, z * d]), 0.004, { sides: 8 });
      if (!p.empty && (i * 3 + j * 5) % 7) k.at([x, y - ch / 2 + (form === "grid" ? 0.013 : 0.006) + r, -d / 2], () => {
        bottle(k, (i + j) % 2 ? "leaf" : "pipered", [0, 0, 0], 0.3, r); k.cyl("paper", [0, 0.07, 0], r * 1.008, 0.075, { sides: 28 }); k.cyl(j % 2 ? "ink" : "accent", [0, 0.262, 0], 0.0155, 0.04, { sides: 20 });
      }, { rx: 90 });
    }
    if (form === "waves") for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) k.tube("main", [[s * (w / 2 - 0.004), 0, z * d], [s * (w / 2 - 0.004), h, z * d]], 0.005, { sides: 10 });
  },
  bottles(k, { w, h }, p) {
    const n = p.n ?? Math.max(2, Math.round(w / 0.08));
    for (let i = 0; i < n; i++) bottle(k, ["leaf", "wax", "clearware", "pipered"][i % 4], [-w / 2 + (w * (i + 0.5)) / n, 0, (i % 2) * 0.03], h * (1 - (i % 3) * 0.14), Math.min(0.034, w / n / 2.1));
    if (p.labels !== false) for (let i = 0; i < n; i++) k.cyl("paper", [-w / 2 + (w * (i + 0.5)) / n, h * 0.2, (i % 2) * 0.03], Math.min(0.034, w / n / 2.1) * 1.008, h * 0.2, { sides: 28 });
  },
  toothbrush(k, { w, h }, p) {
    const n = p.n ?? 2;
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.4, 0], [w * 0.42, h * 0.5], [w * 0.38, h * 0.5], [w * 0.36, 0.006], [0, 0.005]], { sides: 32 });
    if (p.electric) for (let i = 0; i < n; i++) k.at([(i - (n - 1) / 2) * w * 0.3, 0.008, 0], () => {
      k.cyl(["accent", "accent2", "pipeblue", "pipered"][i % 4], [0, 0, 0], w * 0.13, h * 0.62, { sides: 32, bevel: 0.004 });
      k.cyl("print", [0, h * 0.44, w * 0.128], 0.004, 0.0012, { turn: [90, 0, 0], sides: 20 });
      k.cyl("steel", [0, h * 0.62, 0], 0.003, h * 0.14, { sides: 12 }); k.cyl("paper", [0, h * 0.7, 0], 0.005, h * 0.17, { sides: 20 });
      k.cyl("paper", [0, h * 0.9, 0.002], 0.007, 0.012, { turn: [90, 0, 0], sides: 24 });
    });
    else for (let i = 0; i < n; i++) k.at([0, 0.006, 0], () => {
      k.box(["pipeblue", "accent", "leaf", "pipered"][i % 4], [0, 0, 0], [0.009, h * 0.94, 0.006], 0.002);
      k.box("paper", [0, h * 0.82, 0.008], [0.011, 0.026, 0.01], 0.002);
    }, { ry: (i * 360) / n + 90, rx: 9, order: "YXZ" });
    if (p.paste !== false) k.at([0, 0.012, -w * 0.1], () => { k.sheet("sheet", [0, 0, 0], (u, v) => { const a = v * Math.PI * 2; return [Math.cos(a) * 0.017 * (0.55 + 0.45 * u) * 1.05, h * 0.2 + u * h * 0.62,
      -Math.sin(a) * 0.015 * (1 - u * 0.86)]; }, 10, 28, [0.1, 0.1]); k.cyl("accent", [0, h * 0.05, 0], 0.011, h * 0.16, { sides: 24 }); }, { rx: -8, rz: 10 });
  },
  towels(k, { w, h, d }, p) {
    const n = p.n ?? Math.max(1, Math.round(h / 0.055));
    if (p.rolled) {
      // Скатанные рулоном: ряды кладутся в ложбинки нижнего.
      const r = Math.min(w / 6, h / 3.4);
      for (let i = 0, row = 0, left = 3; i < n; i++, left--) {
        if (left === 0) { row++; left = Math.max(1, 3 - row); }
        const [q, count] = [Math.max(1, 3 - row) - left, Math.max(1, 3 - row)];
        const [x, y] = [(q - (count - 1) / 2) * r * 2, r + row * r * 1.74];
        const slot = i % 2 ? "accent2" : "main";
        k.cyl(slot, [x, y, -d / 2], r * 0.98, d, { turn: [90, 0, 0], sides: 36, bevel: r * 0.25 });
        for (const z of [-1, 1]) k.tube("dark", Array.from({ length: 40 }, (_, t) => { const a = t * 0.42; return [x + Math.cos(a) * r * 0.78 * (t / 40), y + Math.sin(a) * r * 0.78 * (t / 40),
          z * (d / 2 + 0.0002)]; }), 0.0007, { sides: 4 });
      }
      return;
    }
    for (let i = 0; i < n; i++) k.at([0, (h * i) / n, 0], () => {
      const t = h / n;
      const slot = i % 2 ? "accent2" : "main";
      // Полотенце сложено втрое: три слоя сходятся в сгиб спереди.
      for (let q = 0; q < 3; q++) k.cushion(slot, [0, (t * q) / 3, -0.004], [w * (1 - (i % 3) * 0.015), t / 3 + 0.002, d - 0.008], { r: 0.008, puff: [0.002, 0.003, 0.004], wrinkle: 0.0012 });
      k.at([-w / 2 + 0.004, t / 2, d / 2 - 0.012], () => k.cyl(slot, [0, 0, 0], t * 0.49, w * (1 - (i % 3) * 0.015) - 0.008, { turn: [0, 0, -90], sides: 24 }));
      if (p.stripe) k.box("accent", [0, t * 0.12, d / 2 - 0.012 + t * 0.48], [w * 0.98, t * 0.7, 0.0012], 0);
    });
  },
  towelhook(k, { w, h, d }, p) {
    if (p.ring) { k.tube("metal", ellipse(0.075, 0.075, 48).map(([a, b]) => [a, h - 0.105 + b, 0]), 0.004, { closed: true, sides: 10 }); }
    k.cyl("metal", [0, h - 0.03, -d / 2], 0.016, d * 0.7, { turn: [90, 0, 0] });
    k.sheet("main", [0, 0, 0], (u, v) => [(v - 0.5) * w * (0.35 + 0.65 * Math.min(1, u * 2.2)), h - 0.02 - u * (h - 0.03), 0.02 * Math.sin(v * 15) * Math.min(1, u * 3) + d * 0.12], 24, 40, [h, w * 1.5]);
  },
  shampoo(k, { w, h, d }, p) {
    wireBasket(k, "metal", [0, 0, 0], [w, 0.05, d], 0.03);
    const n = p.n ?? Math.max(2, Math.floor(w / 0.07));
    for (let i = 0; i < n; i++) k.box("paper", [-w / 2 + (w * (i + 0.5)) / n, h * 0.24, 0.0278], [0.026, h * 0.26, 0.0012], 0.0004);
    for (let i = 0; i < n; i++) k.lathe(p.plain ? "main" : PAINT[i % 6], [-w / 2 + (w * (i + 0.5)) / n, 0.004, 0], [[0, 0], [0.026, 0], [0.028, 0.006], [0.028, h * 0.66], [0.012, h * 0.74], [0.012,
      h * (0.86 + (i % 2) * 0.12)],
      [0, h * (0.87 + (i % 2) * 0.12)]], { sides: 26 });
  },
  hairdryer(k, { w, h, d }, p) {
    const r = w * 0.36;
    k.lathe("main", [0, h * 0.74, -d / 2], [[r * 0.72, 0], [r * 0.96, 0.012], [r, d * 0.2], [r * 0.92, d * 0.5], [r * 0.7, d * 0.72], [r * 0.7, d * 0.8]], { sides: 48, turn: [90, 0, 0] });
    k.cyl("dark", [0, h * 0.74, -d / 2 + 0.003], r * 0.74, 0.003, { turn: [90, 0, 0], sides: 40 });
    for (let i = 1; i < 5; i++) k.tube("metal", ellipse(r * 0.17 * i, r * 0.17 * i, 32).map(([a, b]) => [a, h * 0.74 + b, -d / 2 + 0.002]), 0.0011, { closed: true, sides: 5 });
    const nozzle = p.nozzle ?? "slot";
    if (nozzle === "slot") k.sheet("dark", [0, h * 0.74, d * 0.28], (u, v) => { const a = v * Math.PI * 2; return [Math.cos(a) * r * (0.72 + 0.35 * u), Math.sin(a) * r * (0.72 - 0.56 * u), u * d * 0.22]; }, 8,
      40, [0.1, 0.1]);
    if (nozzle === "diffuser") { k.lathe("dark", [0, h * 0.74, d * 0.28], [[r * 0.72, 0], [r * 1.35, d * 0.14], [r * 1.4, d * 0.2], [0, d * 0.2]], { sides: 48, turn: [90, 0, 0] }); for (let i = 0; i < 14; i++) {
      const [a, q] = [i * 2.4, r * 1.15 * Math.sqrt((i + 0.5) / 14)]; k.cyl("dark", [Math.cos(a) * q, h * 0.74 + Math.sin(a) * q, d * 0.47], 0.004, 0.018, { turn: [90, 0, 0], sides: 12, bevel: 0.002 }); } }
    if (nozzle === "round") k.cyl("dark", [0, h * 0.74, d * 0.28], r * 0.72, d * 0.1, { turn: [90, 0, 0], sides: 36 });
    k.at([0, 0, -d * 0.16], () => {
      k.box("main", [0, 0, 0], [w * 0.36, h * 0.6, 0.034], 0.014, { steps: 5 });
      for (const y of [0.34, 0.44]) k.box("dark", [0, h * y, 0.0165], [w * 0.14, 0.012, 0.004], 0.0018);
      k.tube("cord", [[0, 0.002, 0], [0, -0.0005, 0.004]], 0.004);
    }, { rx: -6 });
    if (p.cord !== false) k.curve("cord", [[0, 0.004, -d * 0.16], [0, 0.003, -d * 0.4], [w * 0.4, 0.003, -d * 0.52], [w * 0.7, 0.003, -d * 0.2], [w * 0.5, 0.003, d * 0.1]], 0.003, { sides: 8 });
  },
  tissue(k, { w, h, d }, p) {
    if (p.round) k.cyl("main", [0, 0, 0], Math.min(w, d) / 2, h * 0.72, { sides: 64, bevel: 0.006 });
    else k.box("main", [0, 0, 0], [w, h * 0.72, d], 0.008, { steps: 3 });
    k.cyl("dark", [0, h * 0.72 - 0.0006, 0], 0.03, 0.001, { sides: 40, sz: 0.4 });
    k.sheet("paper", [0, h * 0.72, 0], (u, v) => [(v - 0.5) * w * 0.4 * (0.4 + u), u * h * 0.36, Math.sin(v * 7) * 0.014 * (0.3 + u)], 10, 20, [0.1, 0.1]);
  },
  organizer(k, { w, h, d }, p) {
    const n = p.n ?? 6;
    k.box("main", [0, 0, 0], [w, 0.012, d], 0.003);
    for (const [x, tall] of [[-0.34, 1], [0, 0.7], [0.34, 0.5]]) k.lathe("main", [x * w, 0.01, 0], [[0, 0], [w * 0.14, 0], [w * 0.14, h * 0.6 * tall], [w * 0.125, h * 0.6 * tall], [w * 0.12, 0.006]], { sides: 32 });
    if (p.clips !== false) for (let i = 0; i < 9; i++) k.at([0.34 * w + Math.cos(i * 2.4) * w * 0.05, 0.0162 + i * 0.0011, Math.sin(i * 2.4) * w * 0.05], () => k.tube("steel", ellipse(0.004, 0.012, 16,
      4).map(([a, b]) => [a, 0, b]), 0.0006, { closed: true, sides: 5 }), { ry: i * 70, rx: i * 9 });
    for (let i = 0; i < n; i++) k.at([-0.34 * w, 0.015, 0], () => { k.cyl(PAINT[i % 6], [0, 0, 0], 0.0038, h * 0.84, { sides: 6 }); k.lathe("lid", [0, h * 0.84, 0], [[0.0038, 0], [0.0011, 0.009], [0, 0.0095]], {
      sides: 12 }); k.lathe("ink", [0, h * 0.84 + 0.0082, 0], [[0.0014, 0], [0, 0.0036]], { sides: 8 }); }, { rx: Math.sin(i * 1.9) * 8, rz: Math.cos(i * 1.9) * 8 });
  },
  papers(k, { w, h, d }, p) {
    const n = p.n ?? Math.max(2, Math.round(h / 0.07));
    for (let i = 0; i < n; i++) k.moves({ kind: "slide", shift: [0, 0, d * 0.5], group: `tray${i}` }, [0, (h * i) / n, 0], () => {
      bin(k, "main", [0, 0, 0], [w, 0.04, d], 0.003);
      if (!p.empty) for (let q = 0; q < 5; q++) k.at([0, 0.004 + q * 0.0032, 0], () => k.box("paper", [0, 0, 0], [w - 0.03, 0.003, d - 0.03], 0.0003), { ry: ((q * 37 + i * 11) % 7) * 0.4 - 1.2 });
    });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("metal", [x * (w / 2 - 0.006), 0, z * (d / 2 - 0.006)], 0.004, h * 0.92, { sides: 10 });
  },
  globe(k, { w, h }, p) {
    if (p.light) { k.light([0, h * 0.6, w * 0.6], { power: 90, kelvin: 2700 }); }
    k.lathe("legs", [0, 0, 0], p.base === "disc" ? [[0, 0], [w * 0.32, 0], [w * 0.32, 0.012], [0.006, 0.012], [0.006, h * 0.58 - w * 0.468]] : [[0, 0], [w * 0.3, 0], [w * 0.3, 0.008], [w * 0.26, 0.014],
      [w * 0.24, 0.022], [0.026, 0.03], [0.016, 0.042], [0.024, 0.056], [0.012, 0.066], [0.012, h * 0.58 - w * 0.468]], { sides: 56 });
    k.at([0, h * 0.58, 0], () => {
      k.moves({ kind: "turn", axis: "y", angle: 300 }, [0, 0, 0], () => {
        k.ball("pipeblue", [0, 0, 0], w * 0.42, { sides: 56 });
        // Материки лежат на шаре: к берегам они сходят на нет.
        for (const [lat, lon, size] of [[0.85, 0.2, 0.42], [-0.35, 0.75, 0.4], [0.75, 1.7, 0.62], [0.1, 2.05, 0.46], [0.6, 3.1, 0.5], [-0.45, 3.9, 0.3], [0.7, 4.6, 0.52], [-0.3, 5.15, 0.44], [-1.45, 0, 0.36]])
          k.sheet("leaf", [0, 0, 0], (u, v) => {
            const a = v * Math.PI * 2;
            const q = u * size * (0.72 + 0.2 * Math.sin(a * 2 + lon * 5) + 0.12 * Math.sin(a * 5 + lat * 9));
            const [up, east] = [q * Math.cos(a), q * Math.sin(a)];
            const y = Math.max(-1.5, Math.min(1.5, lat + up));
            const x = lon + east / Math.max(0.35, Math.cos(y));
            const r = w * (0.4225 - 0.006 * u ** 6);
            return [Math.cos(y) * Math.sin(x) * r, Math.sin(y) * r, Math.cos(y) * Math.cos(x) * r];
          }, 7, 36, [size * w, size * w]);
      });
      k.cyl("metal", [0, -w * 0.47, 0], 0.003, w * 0.94, { sides: 12 });
      k.tube("metal", Array.from({ length: 25 }, (_, i) => [Math.cos(-Math.PI / 2 + (i / 24) * Math.PI) * w * 0.47, Math.sin(-Math.PI / 2 + (i / 24) * Math.PI) * w * 0.47, 0]), 0.005);
    }, { rz: -23 });
  },
  frames(k, { w, h, d }, p) {
    const n = p.n ?? Math.max(1, Math.round(w / 0.16));
    for (let i = 0; i < n; i++) k.at([-w / 2 + (w * (i + 0.5)) / n, 0, (i % 2) * 0.03 - 0.01], () => {
      const tall = h * (1 - (i % 2) * 0.24);
      k.box("main", [0, 0, 0], [w / n - 0.014, tall, 0.014], 0.003);
      k.box("paper", [0, 0.014, 0.0068], [w / n - 0.044, tall - 0.028, 0.002], 0);
      const [pw, ph] = [(w / n - 0.044) * (p.mat === false ? 1 : 0.72), (tall - 0.028) * (p.mat === false ? 1 : 0.74)];
      // Снимок: небо, холмы и солнце — чтобы в рамке была картинка, а не цветной прямоугольник.
      k.at([0, 0.014 + (tall - 0.028 - ph) / 2, 0.0088], () => {
        k.box(["uisky", "bloom", "lid", "uiteal"][i % 4], [0, 0, 0], [pw, ph, 0.0004], 0);
        k.cyl("wax", [pw * (i % 2 ? -0.22 : 0.2), ph * 0.72, 0.0003], pw * 0.1, 0.0003, { turn: [90, 0, 0], sides: 24 });
        for (const [q, slot] of ["stem", "leaf"].entries()) k.plate(slot, [0, 0, 0.0005 + q * 0.0004], [[-pw / 2, 0], ...Array.from({ length: 9 }, (_, t) => [-pw / 2 + (pw * t) / 8,
          ph * (0.42 - q * 0.18 + 0.08 * Math.sin(t * 0.9 + i + q * 2))]), [pw / 2, 0]], 0.0003, {});
      });
      if (p.glass !== false) k.box("glass", [0, 0.014, 0.0112], [w / n - 0.044, tall - 0.028, 0.0008], 0);
      k.box("dark", [0, 0, -d * 0.3], [0.04, tall * 0.5, 0.004], 0.001, { turn: [16, 0, 0] });
    }, { rx: -9 });
  },
  wreath(k, { w, d }, p) {
    const kind = p.leaves ?? "green";
    const [leafSlot, berry] = { green: ["leaf", "pipered"], olive: ["stem", "ink"], dry: ["grass", "bloom"], cotton: ["bark", "ceramic"] }[kind];
    k.tube("bark", ellipse(w * 0.38, w * 0.38, 56).map(([x, y]) => [x, w / 2 + y, 0]), w * 0.035, { closed: true, sides: 10 });
    for (let i = 0; i < 120; i++) {
      const a = i * 0.37;
      const r = w * (0.38 + 0.055 * Math.sin(i * 1.7));
      if (p.half && Math.sin(a) > 0.25) continue;
      k.at([Math.cos(a) * r, w / 2 + Math.sin(a) * r, Math.sin(i * 2.3) * d * 0.18], () => k.ball(i % 11 ? leafSlot : berry, [0, 0, 0], i % 11 ? [0.035, 0.012, 0.016] : 0.012, { sides: 10, rows: 6 }), {
        rz: (a * 180) / Math.PI + 50 });
    }
  },
  xmas(k, { w, h }, p) {
    const tint = { classic: ["pipered", "wax", "steel"], gold: ["brassy", "wax", "copper"], blue: ["pipeblue", "steel", "ceramic"], none: [] }[p.toys ?? "classic"].map((c) => (c === "brassy" ? "uiamber" : c));
    if (p.base !== "none") k.lathe(p.base === "basket" ? "cane" : "pipered", [0, 0, 0], [[0, 0], [w * 0.2, 0], [w * 0.23, h * 0.09], [w * 0.215, h * 0.09], [w * 0.19, 0.01], [0, 0.01]], { sides: 40 });
    k.cyl("bark", [0, 0, 0], 0.03, h * 0.2);
    for (let j = 0; j < 9; j++) {
      const [r, y] = [(w / 2) * (1 - j / 9.6), h * (0.12 + j * 0.092)];
      // Ярус — кольцо лап, а не гладкая юбка: каждая веточка своя.
      k.lathe("leaf", [0, y, 0], [[r * 0.05, h * 0.045], [r * 0.7, h * 0.012], [r * 0.3, h * 0.13], [0, h * 0.17]], { sides: 22 });
      const twigs = Math.round(14 + r * 46);
      for (let i = 0; i < twigs; i++) k.at([0, y + h * 0.05, 0], () => k.at([0, 0, 0], () => k.lathe(p.snow && i % 2 ? "ceramic" : "leaf", [0, 0, 0], [[0, 0], [0.024, r * 0.3], [0.019, r * 0.75], [0, r * 1.02]],
        { sides: 7, sz: 0.5 }), { rz: -(100 + ((i * 5) % 9)) }), { ry: (i * 360) / twigs + j * 11 });
      if (tint.length) for (let i = 0; i < 6; i++) k.ball(tint[(i + j) % 3], hung(h, r, j, y, i * 1.05 + j, 0.9), 0.026, { sides: 20 });
      if (p.lights !== false) for (let i = 0; i < 8; i++) k.ball("glow", hung(h, r, j, y, i * 0.785 + j * 0.4, 0.82, 0.012), 0.007, { sides: 8, rows: 6 });
    }
    if ((p.top ?? "star") === "star") k.at([0, h * 0.985, 0], () => k.plate("uiamber", [0, 0, -0.008], Array.from({ length: 10 }, (_, i) => {
      const q = i % 2 ? 0.026 : 0.062; return [Math.sin((i * Math.PI) / 5) * q, Math.cos((i * Math.PI) / 5) * q]; }), 0.016, { r: 0.002 }));
    if (p.top === "spire") k.lathe("pipered", [0, h * 0.95, 0], [[0.012, 0], [0.02, 0.02], [0.008, 0.045], [0.014, 0.06], [0.003, 0.09], [0, 0.14]], { sides: 24 });
    if (p.lights !== false) k.light([0, h * 0.5, 0], { power: 160, kelvin: 2500 });
  },
  tray(k, { w, h, d }, p) {
    bin(k, "main", [0, 0, 0], [w, h * 0.3, d], 0.008);
    for (const s of [-1, 1]) k.pipe("main", [[s * (w / 2 - 0.004), h * 0.28, -d * 0.2], [s * (w / 2 - 0.004), h * 0.7, -d * 0.16], [s * (w / 2 - 0.004), h * 0.7, d * 0.16], [s * (w / 2 - 0.004), h * 0.28,
      d * 0.2]], 0.006, 0.02);
    if (p.empty) return;
    cup(k, "ceramic", [-w * 0.26, 0.008, -d * 0.12]); k.cyl("bark", [-w * 0.26, 0.084, -d * 0.12], 0.0325, 0.0008, { sides: 28 });
    k.cushion("accent", [w * 0.3, 0.008, d * 0.02], [w * 0.2, 0.012, d * 0.62], { r: 0.005, puff: [0.002, 0.002, 0.002] });
    plateOf(k, "ceramic", [w * 0.02, 0.008, d * 0.05], Math.min(0.095, d * 0.34));
    // Круассан: дуга из витков, толще посередине.
    for (let i = -4; i <= 4; i++) k.at([w * 0.02 + Math.sin(i * 0.3) * 0.05, 0.028, d * 0.05 + 0.02 - Math.cos(i * 0.3) * 0.03], () => k.ball("lid", [0, 0, 0], [0.0105, 0.018 * (1 - Math.abs(i) * 0.14),
      0.02 * (1 - Math.abs(i) * 0.13)], { sides: 18 }), { ry: -i * 17 });
  },
  cooktools(k, { w, h }, p) {
    const n = p.n ?? 6;
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.42, 0], [w * 0.46, h * 0.44], [w * 0.42, h * 0.44], [w * 0.38, 0.008], [0, 0.006]], { sides: 40 });
    for (let i = 0; i < n; i++) k.at([0, 0.01, 0], () => {
      const slot = p.set === "steel" ? "steel" : p.set === "wood" ? "legs" : i % 2 ? "legs" : "dark";
      k.cyl(slot === "dark" ? "steel" : slot, [0, 0, 0], 0.005, h * 0.74, { sides: 12 });
      // Ложка, лопатка со щелями, венчик и половник — по очереди.
      if (i % 4 === 0) k.ball(slot, [0, h * 0.84, 0], [0.027, h * 0.11, 0.008]);
      if (i % 4 === 1) { k.box(slot, [0, h * 0.72, 0], [0.058, h * 0.26, 0.005], 0.002, { steps: 2 }); for (let q = -1; q < 2; q++) k.box("black", [q * 0.014, h * 0.78, 0], [0.004, h * 0.14, 0.0054], 0.0002); }
      if (i % 4 === 2) for (let q = 0; q < 5; q++) k.at([0, h * 0.72, 0], () => k.curve("steel", [[0, 0, 0], [0.026, h * 0.11, 0], [0.02, h * 0.22, 0], [0, h * 0.26, 0], [-0.02, h * 0.22, 0], [-0.026, h * 0.11,
        0], [0, 0, 0]], 0.0011, { sides: 5 }), { ry: q * 36 });
      if (i % 4 === 3) k.at([0, h * 0.8, 0.014], () => k.lathe(slot, [0, 0, 0], [[0, 0], [0.026, 0.006], [0.036, 0.026], [0.034, 0.026], [0.024, 0.009], [0, 0.003]], { sides: 32 }), { rx: 80 });
    }, { ry: (i * 360) / n, rx: 12, order: "YXZ" });
  },
  grater(k, { w, h, d }, p) {
    if (p.form === "flat") {
      k.plate("steel", [0, h * 0.34, 0], [[-w * 0.4, 0], [w * 0.4, 0], [w * 0.4, h * 0.6], [-w * 0.4, h * 0.6]], 0.0014, { r: 0.0004 });
      for (let i = 0; i < 66; i++) k.ball("dark", [((i % 6) - 2.5) * w * 0.12, h * (0.38 + Math.floor(i / 6) * 0.05), 0.0016], [0.0036, 0.003, 0.0016], { sides: 8, rows: 6 });
      k.box("legs", [0, 0, 0.0007], [0.026, h * 0.36, 0.018], 0.007, { steps: 4 });
      return;
    }
    k.at([0, 0, 0], () => k.lathe("steel", [0, 0, 0], [[w * 0.68, 0], [w * 0.42, h * 0.8], [0, h * 0.8]], { sides: 4, turn: [0, 45, 0], smooth: false }), { s: [1, 1, d / w] });
    for (let i = 0; i < 40; i++) k.at([0, 0, 0], () => k.ball("dark", [((i % 5) - 2) * w * 0.12, h * (0.12 + Math.floor(i / 5) * 0.08), d * (0.4534 - 0.0184 * Math.floor(i / 5))], [0.004, 0.005, 0.003], { sides: 8,
      rows: 6 }));
    k.pipe("dark", [[-w * 0.24, h * 0.8, 0], [-w * 0.24, h, 0], [w * 0.24, h, 0], [w * 0.24, h * 0.8, 0]], 0.007, 0.02);
  },
};
export const smallware = (k, o, p) => THINGS[p.what](k, o, p);
