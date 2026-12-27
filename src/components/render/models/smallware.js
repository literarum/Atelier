/** Мелкие вещи: посуда, кухонные принадлежности, ванная, рабочий стол, прихожая, инструменты, детское. */
import { bin, bottle, wireBasket } from "./carcass.js";
import { ellipse } from "../geometry.js";
import { PASTIMES, PAINT } from "./pastimes.js";

const cup = (k, slot, [x, y, z], r = 0.036, h = 0.085) => {
  k.lathe(slot, [x, y, z], [[0, 0], [r * 0.8, 0], [r, 0.01], [r, h], [r * 0.92, h], [r * 0.88, 0.012], [0, 0.01]], { sides: 32 });
  k.curve(slot, [[x + r * 0.95, y + h * 0.78, z], [x + r * 1.75, y + h * 0.7, z], [x + r * 1.7, y + h * 0.35, z], [x + r * 0.95, y + h * 0.25, z]], 0.0042);
};
const plateOf = (k, slot, [x, y, z], r) => k.lathe(slot, [x, y, z], [[0, 0], [r * 0.6, 0], [r, r * 0.13], [r * 0.985, r * 0.155], [r * 0.58, 0.005], [0, 0.004]], { sides: 48 });

const THINGS = {
  ...PASTIMES,
  knives(k, { w, h, d }) {
    k.at([0, 0, 0], () => k.box("main", [0, 0, 0], [w, h * 0.6, d * 0.8], 0.008, { grain: "x" }), { rx: 0 });
    for (let i = 0; i < 5; i++) k.box("dark", [-w * 0.36 + w * 0.18 * i, h * 0.58, (i % 2 ? -1 : 1) * d * 0.14], [0.018, h * 0.36 - (i % 3) * 0.02, 0.022], 0.006, { steps: 3 });
  },
  knifebar(k, { w, h, d }) {
    k.box("main", [0, h * 0.6, 0], [w, 0.045, d * 0.6], 0.003, { grain: "x" });
    for (let i = 0; i < 5; i++) {
      const x = -w * 0.4 + w * 0.2 * i;
      k.box("steel", [x, h * 0.62 - h * 0.1, d * 0.34], [0.03 - i * 0.003, h * 0.3, 0.002], 0.0006);
      k.box("dark", [x, h * 0.2, d * 0.34], [0.02, h * 0.33, 0.016], 0.005, { steps: 3 });
    }
  },
  board(k, { w, h, d }) {
    k.at([0, 0, 0], () => k.box("main", [0, 0, 0], [w, h, d], Math.min(0.006, d * 0.3), { steps: 3, grain: "x" }));
  },
  boards(k, { w, h, d }) {
    k.box("main", [0, 0, 0], [w, 0.03, d], 0.004);
    for (let i = 0; i < 4; i++) k.box(["main", "accent2", "accent", "legs"][i], [0, 0.03, -d * 0.32 + d * 0.2 * i], [w * (0.94 - i * 0.06), h * (0.96 - i * 0.09), 0.012], 0.004, { grain: "y" });
  },
  spices(k, { w, h, d }) {
    const n = Math.max(3, Math.floor(w / 0.055));
    const rows = Math.max(1, Math.round(h / 0.13));
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.006), 0, 0], [0.012, h, d], 0.002);
    for (let j = 0; j < rows; j++) {
      k.box("main", [0, (h * j) / rows, 0], [w - 0.024, 0.01, d], 0.001, { grain: "x" });
      k.tube("metal", [[-w / 2 + 0.01, (h * j) / rows + 0.04, d / 2 - 0.004], [w / 2 - 0.01, (h * j) / rows + 0.04, d / 2 - 0.004]], 0.0025);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.034 + ((w - 0.068) * i) / (n - 1);
        k.cyl(PAINT[(i + j) % 6], [x, (h * j) / rows + 0.012, 0], 0.018, 0.045, { sides: 20 });
        k.cyl("clearware", [x, (h * j) / rows + 0.011, 0], 0.021, 0.07, { sides: 20 });
        k.cyl("steel", [x, (h * j) / rows + 0.08, 0], 0.021, 0.014, { sides: 20 });
      }
    }
  },
  bread(k, { w, h, d }) {
    k.box("main", [0, 0, 0], [w, 0.016, d], 0.004, { grain: "x" });
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.007), 0, 0], [0.014, h * 0.9, d], 0.003);
    k.box("main", [0, 0, -d / 2 + 0.007], [w, h * 0.9, 0.014], 0.003, { grain: "x" });
    k.box("main", [0, h * 0.88, -d * 0.1], [w, 0.016, d * 0.8], 0.004, { grain: "x" });
    k.moves({ kind: "turn", axis: "x", angle: 95 }, [0, 0.016, d / 2 - 0.008], () => {
      k.box("main", [0, 0, 0], [w - 0.004, h * 0.86, 0.014], 0.003, { grain: "x" });
      k.ball("metal", [0, h * 0.7, 0.018], 0.011);
    });
    k.inside(() => k.ball("lid", [0, 0.07, 0], [w * 0.34, 0.06, d * 0.3]));
  },
  jars(k, { w, h, d }) {
    const n = Math.max(2, Math.round(w / (d * 1.05)));
    for (let i = 0; i < n; i++) {
      const [r, tall] = [d * 0.46, h * (1 - i * 0.16)];
      const x = -w / 2 + r + ((w - 2 * r) * i) / Math.max(1, n - 1);
      k.lathe("clearware", [x, 0, 0], [[0, 0], [r, 0], [r, tall * 0.84], [r * 0.9, tall * 0.88]], { sides: 36 });
      k.cyl(PAINT[(i * 2 + 3) % 6], [x, 0.004, 0], r * 0.93, tall * (0.6 - i * 0.08), { sides: 32 });
      k.moves({ kind: "slide", shift: [0, 0.08, 0] }, [x, tall * 0.86, 0], () => k.cyl("main", [0, 0, 0], r * 0.96, tall * 0.13, { bevel: 0.004, sides: 36 }));
    }
  },
  fruit(k, { w, h, d }) {
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.22, 0], [w * 0.4, h * 0.3], [w * 0.5, h * 0.62], [w * 0.485, h * 0.62], [w * 0.38, h * 0.32], [0, 0.012]], { sides: 56, sz: d / w });
    // Нижний слой лежит на дне и стенках, три плода — сверху.
    const spots = [[0, 0, 0.045], ...ellipse(w * 0.215, w * 0.215, 5).map(([x, z]) => [x, z, 0.06]), ...ellipse(w * 0.12, w * 0.12, 3).map(([x, z]) => [x, z, 0.108])];
    spots.forEach(([x, z, y], i) => k.ball(["pipered", "leaf", "wax", "bloom"][i % 4], [x, y, (z * d) / w], 0.036, { sides: 24 }));
  },
  tableset(k, { w, d }) {
    const n = Math.max(1, Math.round(w / 0.5));
    for (let i = 0; i < n; i++) k.at([-w / 2 + (w * (i + 0.5)) / n, 0, 0], () => {
      k.box("accent", [0, 0, 0], [0.42, 0.002, d], 0.0005);
      plateOf(k, "main", [0, 0.002, 0], 0.135);
      plateOf(k, "main", [0, 0.0062, 0], 0.1);
      for (const [x, tall] of [[-0.165, 0.19], [0.16, 0.21], [0.185, 0.19]]) k.box("metal", [x, 0.003, 0], [0.014, 0.002, tall], 0.001);
      k.lathe("clearware", [0.13, 0.002, -d * 0.36], [[0, 0], [0.03, 0], [0.004, 0.006], [0.004, 0.08], [0.034, 0.12], [0.028, 0.19]], { sides: 28 });
    });
  },
  teaset(k, { w, h, d }) {
    k.box("legs", [0, 0, 0], [w, 0.014, d], 0.006, { steps: 3, grain: "x" });
    k.lathe("main", [-w * 0.2, 0.014, 0], [[0, 0], [0.04, 0], [0.07, h * 0.3], [0.06, h * 0.62], [0.03, h * 0.72]], { sides: 44 });
    k.moves({ kind: "slide", shift: [0, 0.06, 0] }, [-w * 0.2, 0.014 + h * 0.7, 0], () => k.lathe("main", [0, 0, 0], [[0, 0], [0.034, 0], [0.02, 0.014], [0.008, 0.02], [0.01, 0.034], [0, 0.036]], { sides: 32 }));
    k.curve("main", [[-w * 0.2 + 0.06, h * 0.3, 0], [-w * 0.2 + 0.1, h * 0.44, 0], [-w * 0.2 + 0.12, h * 0.66, 0]], (t) => 0.011 - 0.005 * t);
    k.curve("main", [[-w * 0.2 - 0.06, h * 0.6, 0], [-w * 0.2 - 0.11, h * 0.56, 0], [-w * 0.2 - 0.1, h * 0.3, 0], [-w * 0.2 - 0.066, h * 0.24, 0]], 0.0055);
    for (const z of [-1, 1]) cup(k, "main", [w * 0.26, 0.014, z * d * 0.22], 0.034, 0.06);
  },
  mugs(k, { w, h }) {
    k.cyl("main", [0, 0, 0], w * 0.32, 0.014, { sides: 48 });
    k.cyl("main", [0, 0.01, 0], 0.009, h - 0.02);
    for (let i = 0; i < 6; i++) k.at([0, h * (0.5 + 0.28 * (i % 2)), 0], () => {
      k.tube("main", [[0, 0, 0], [0.034, 0.012, 0]], 0.005);
      k.at([0.088, -0.045, 0], () => cup(k, PAINT[i], [0, 0, 0], 0.034, 0.075), { ry: 180 });
    }, { ry: i * 60 });
  },
  dishrack(k, { w, h, d }) {
    bin(k, "plate", [0, 0, 0], [w, 0.025, d]);
    wireBasket(k, "main", [0, 0.03, 0], [w * 0.96, h * 0.3, d * 0.92], 0.04);
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("main", [x * w * 0.46, 0.003, z * d * 0.44], 0.005, 0.028, { sides: 12 });
    k.tube("main", [[-w * 0.48, 0.03, 0], [w * 0.48, 0.03, 0]], 0.004, { sides: 8 });
    for (let i = 0; i < 7; i++) k.lathe("ceramic", [-w * 0.36 + i * 0.045, 0.143, 0], [[0, 0], [0.07, 0], [0.115, 0.014], [0.07, 0.005], [0, 0.004]], { sides: 32, turn: [0, 0, 78] });
    for (let i = 0; i < 3; i++) k.lathe("clearware", [w * 0.34, 0.0325, -d * 0.28 + i * d * 0.26], [[0.033, 0], [0.033, 0.1], [0, 0.102]], { sides: 24 });
  },
  scalesk(k, { w, h, d }) {
    k.box("main", [0, 0.004, 0], [w, h - 0.004, d], 0.006, { steps: 3 });
    k.box("screen", [0, h, d * 0.38], [w * 0.36, 0.0008, d * 0.12], 0);
  },
  pan(k, { w, h, d }) {
    const r = d * 0.5;
    k.lathe("main", [-w / 2 + r, 0, 0], [[0, 0], [r * 0.82, 0], [r, h * 0.9], [r * 1.02, h], [r * 0.97, h], [r * 0.8, 0.005], [0, 0.005]], { sides: 56 });
    k.at([-w / 2 + r * 1.95, h * 0.8, 0], () => k.box("dark", [(w - 2 * r) / 2, 0, 0], [w - 2 * r, 0.016, 0.026], 0.007, { steps: 4 }), { rz: 6 });
  },
  pot(k, { w, h }) {
    const r = w * 0.4;
    k.lathe("main", [0, 0, 0], [[0, 0], [r, 0], [r * 1.02, 0.005], [r * 1.02, h * 0.74], [r * 0.98, h * 0.74], [r * 0.97, 0.008], [0, 0.006]], { sides: 56 });
    for (const s of [-1, 1]) k.pipe("metal", [[s * r, h * 0.6, -0.04], [s * w * 0.5, h * 0.6, -0.04], [s * w * 0.5, h * 0.6, 0.04], [s * r, h * 0.6, 0.04]], 0.006, 0.014);
    k.moves({ kind: "slide", shift: [0.12, 0.14, 0] }, [0, h * 0.74, 0], () => k.lathe("main", [0, 0, 0], [[r * 1.03, 0], [r * 0.7, h * 0.1], [0.016, h * 0.14], [0.012, h * 0.2], [0.02, h * 0.25], [0,
      h * 0.26]], { sides: 56 }));
  },
  paperroll(k, { w, h }) {
    k.cyl("metal", [0, 0, 0], w * 0.5, 0.01, { sides: 48 });
    k.cyl("metal", [0, 0.008, 0], 0.007, h - 0.01);
    k.lathe("paper", [0, 0.012, 0], [[0.02, 0], [w * 0.42, 0], [w * 0.42, h * 0.8], [0.02, h * 0.8], [0.02, 0]], { sides: 56 });
  },
  winerack(k, { w, h, d }) {
    const [nx, ny] = [Math.max(1, Math.round(w / 0.11)), Math.max(1, Math.round(h / 0.11))];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const [x, y] = [-w / 2 + (w * (i + 0.5)) / nx, (h * (j + 0.5)) / ny];
      for (const z of [-0.36, 0.36]) k.tube("main", ellipse(w / nx / 2, h / ny / 2, 28).map(([a, b]) => [x + a, y + b, z * d]), 0.004, { closed: true, sides: 8 });
      if ((i * 3 + j * 5) % 7) k.at([x, y - h / ny / 2 + 0.0395, -d / 2], () => bottle(k, (i + j) % 2 ? "leaf" : "pipered", [0, 0, 0], 0.3, 0.037), { rx: 90 });
    }
  },
  bottles(k, { w, h }) {
    const n = Math.max(2, Math.round(w / 0.08));
    for (let i = 0; i < n; i++) bottle(k, ["leaf", "wax", "clearware", "pipered"][i % 4], [-w / 2 + (w * (i + 0.5)) / n, 0, (i % 2) * 0.03], h * (1 - (i % 3) * 0.14), 0.034);
  },
  toothbrush(k, { w, h }) {
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.4, 0], [w * 0.42, h * 0.5], [w * 0.38, h * 0.5], [w * 0.36, 0.006], [0, 0.005]], { sides: 32 });
    for (const [s, slot] of [[-1, "pipeblue"], [1, "accent"]]) k.at([s * 0.012, 0.01, 0], () => {
      k.box(slot, [0, 0, 0], [0.009, h * 0.94, 0.006], 0.002);
      k.box("paper", [0, h * 0.82, 0.008], [0.011, 0.026, 0.01], 0.002);
    }, { rz: -s * 9 });
  },
  towels(k, { w, h, d }) {
    const n = Math.max(1, Math.round(h / 0.055));
    for (let i = 0; i < n; i++) k.cushion(i % 2 ? "accent2" : "main", [0, (h * i) / n, 0], [w, h / n + 0.004, d], { r: 0.02, puff: [0.006, 0.006, 0.01], wrinkle: 0.002 });
  },
  towelhook(k, { w, h, d }) {
    k.cyl("metal", [0, h - 0.03, -d / 2], 0.016, d * 0.7, { turn: [90, 0, 0] });
    k.sheet("main", [0, 0, 0], (u, v) => [(v - 0.5) * w * (0.35 + 0.65 * Math.min(1, u * 2.2)), h - 0.02 - u * (h - 0.03), 0.02 * Math.sin(v * 15) * Math.min(1, u * 3) + d * 0.12], 24, 40, [h, w * 1.5]);
  },
  shampoo(k, { w, h, d }) {
    wireBasket(k, "metal", [0, 0, 0], [w, 0.05, d], 0.03);
    const n = Math.max(2, Math.floor(w / 0.07));
    for (let i = 0; i < n; i++) k.lathe(PAINT[i % 6], [-w / 2 + (w * (i + 0.5)) / n, 0.004, 0], [[0, 0], [0.026, 0], [0.028, 0.006], [0.028, h * 0.66], [0.012, h * 0.74], [0.012, h * (0.86 + (i % 2) * 0.12)],
      [0, h * (0.87 + (i % 2) * 0.12)]], { sides: 26 });
  },
  hairdryer(k, { w, h, d }) {
    k.cyl("main", [0, h * 0.74, -d / 2], w * 0.36, d * 0.8, { turn: [90, 0, 0], bevel: 0.01, sides: 40 });
    k.cyl("dark", [0, h * 0.74, d * 0.28], w * 0.26, d * 0.22, { turn: [90, 0, 0], sides: 36 });
    k.at([0, 0, -d * 0.16], () => k.box("main", [0, 0, 0], [w * 0.36, h * 0.6, 0.034], 0.014, { steps: 5 }), { rx: -6 });
  },
  tissue(k, { w, h, d }) {
    k.box("main", [0, 0, 0], [w, h * 0.72, d], 0.008, { steps: 3 });
    k.sheet("paper", [0, h * 0.72, 0], (u, v) => [(v - 0.5) * w * 0.4 * (0.4 + u), u * h * 0.36, Math.sin(v * 7) * 0.014 * (0.3 + u)], 10, 20, [0.1, 0.1]);
  },
  organizer(k, { w, h, d }) {
    k.box("main", [0, 0, 0], [w, 0.012, d], 0.003);
    for (const [x, tall] of [[-0.34, 1], [0, 0.7], [0.34, 0.5]]) k.lathe("main", [x * w, 0.01, 0], [[0, 0], [w * 0.14, 0], [w * 0.14, h * 0.6 * tall], [w * 0.125, h * 0.6 * tall], [w * 0.12, 0.006]], { sides: 32 });
    for (let i = 0; i < 6; i++) k.at([-0.34 * w, 0.015, 0], () => k.cyl(PAINT[i], [0, 0, 0], 0.0038, h * 0.92, { sides: 6 }), { rx: Math.sin(i * 1.9) * 8, rz: Math.cos(i * 1.9) * 8 });
  },
  papers(k, { w, h, d }) {
    const n = Math.max(2, Math.round(h / 0.07));
    for (let i = 0; i < n; i++) k.moves({ kind: "slide", shift: [0, 0, d * 0.5], group: `tray${i}` }, [0, (h * i) / n, 0], () => {
      bin(k, "main", [0, 0, 0], [w, 0.04, d], 0.003);
      k.box("paper", [0, 0.004, 0], [w - 0.03, 0.014, d - 0.03], 0.001);
    });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("metal", [x * (w / 2 - 0.006), 0, z * (d / 2 - 0.006)], 0.004, h * 0.92, { sides: 10 });
  },
  globe(k, { w, h }) {
    k.lathe("legs", [0, 0, 0], [[0, 0], [w * 0.3, 0], [w * 0.28, 0.02], [0.016, 0.03], [0.012, h * 0.58 - w * 0.468]], { sides: 40 });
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
  frames(k, { w, h, d }) {
    const n = Math.max(1, Math.round(w / 0.16));
    for (let i = 0; i < n; i++) k.at([-w / 2 + (w * (i + 0.5)) / n, 0, (i % 2) * 0.03 - 0.01], () => {
      const tall = h * (1 - (i % 2) * 0.24);
      k.box("main", [0, 0, 0], [w / n - 0.014, tall, 0.014], 0.003);
      k.box("paper", [0, 0.014, 0.0068], [w / n - 0.044, tall - 0.028, 0.002], 0);
      k.box(PAINT[i % 6], [0, tall * 0.26, 0.0082], [(w / n) * 0.4, tall * 0.42, 0.0006], 0);
      k.box("dark", [0, 0, -d * 0.3], [0.04, tall * 0.5, 0.004], 0.001, { turn: [16, 0, 0] });
    }, { rx: -9 });
  },
  wreath(k, { w, d }) {
    k.tube("bark", ellipse(w * 0.38, w * 0.38, 56).map(([x, y]) => [x, w / 2 + y, 0]), w * 0.035, { closed: true, sides: 10 });
    for (let i = 0; i < 120; i++) {
      const a = i * 0.37;
      const r = w * (0.38 + 0.055 * Math.sin(i * 1.7));
      k.at([Math.cos(a) * r, w / 2 + Math.sin(a) * r, Math.sin(i * 2.3) * d * 0.18], () => k.ball(i % 11 ? "leaf" : "pipered", [0, 0, 0], i % 11 ? [0.035, 0.012, 0.016] : 0.012, { sides: 10, rows: 6 }), {
        rz: (a * 180) / Math.PI + 50 });
    }
  },
  xmas(k, { w, h }) {
    k.cyl("bark", [0, 0, 0], 0.03, h * 0.2);
    for (let j = 0; j < 9; j++) {
      const [r, y] = [(w / 2) * (1 - j / 9.6), h * (0.12 + j * 0.092)];
      k.lathe("leaf", [0, y, 0], [[r * 0.05, h * 0.045], [r, 0], [r * 0.96, 0.02], [r * 0.3, h * 0.15], [0, h * 0.17]], { sides: 22 });
      for (let i = 0; i < 6; i++) k.ball(["pipered", "wax", "steel"][(i + j) % 3], [Math.cos(i * 1.05 + j) * r * 0.94, y, Math.sin(i * 1.05 + j) * r * 0.94], 0.026, { sides: 20 });
      for (let i = 0; i < 8; i++) k.ball("glow", [Math.cos(i * 0.785 + j * 0.4) * r * 0.9, y + 0.03, Math.sin(i * 0.785 + j * 0.4) * r * 0.9], 0.007, { sides: 8, rows: 6 });
    }
    k.ball("wax", [0, h * 0.99, 0], 0.04);
    k.light([0, h * 0.5, 0], { power: 160, kelvin: 2500 });
  },
  tray(k, { w, h, d }) {
    bin(k, "main", [0, 0, 0], [w, h * 0.3, d], 0.008);
    cup(k, "ceramic", [-w * 0.22, 0.008, 0]);
    k.cushion("accent", [w * 0.2, 0.008, 0], [w * 0.3, 0.02, d * 0.6], { r: 0.008, puff: [0.002, 0.004, 0.002] });
  },
  cooktools(k, { w, h }) {
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.42, 0], [w * 0.46, h * 0.44], [w * 0.42, h * 0.44], [w * 0.38, 0.008], [0, 0.006]], { sides: 40 });
    for (let i = 0; i < 6; i++) k.at([0, 0.01, 0], () => {
      k.cyl(i % 2 ? "legs" : "metal", [0, 0, 0], 0.005, h * 0.74, { sides: 10 });
      k.ball(i % 2 ? "legs" : "dark", [0, h * 0.84, 0], [0.028, h * 0.12, 0.007]);
    }, { rx: Math.sin(i * 1.05) * 13, rz: Math.cos(i * 1.05) * 13 });
  },
  grater(k, { w, h, d }) {
    k.at([0, 0, 0], () => k.lathe("steel", [0, 0, 0], [[w * 0.68, 0], [w * 0.42, h * 0.8], [0, h * 0.8]], { sides: 4, turn: [0, 45, 0], smooth: false }), { s: [1, 1, d / w] });
    for (let i = 0; i < 40; i++) k.at([0, 0, 0], () => k.ball("dark", [((i % 5) - 2) * w * 0.12, h * (0.12 + Math.floor(i / 5) * 0.08), d * (0.4534 - 0.0184 * Math.floor(i / 5))], [0.004, 0.005, 0.003], { sides: 8,
      rows: 6 }));
    k.pipe("dark", [[-w * 0.24, h * 0.8, 0], [-w * 0.24, h, 0], [w * 0.24, h, 0], [w * 0.24, h * 0.8, 0]], 0.007, 0.02);
  },
};
export const smallware = (k, o, p) => THINGS[p.what](k, o, p);
