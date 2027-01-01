/** Отопление, вентиляция и уборка. */
import { ellipse } from "../geometry.js";
import { run } from "./carcass.js";

function radiatorIron(k, { w, d, h }) {
  // Чугунная «гармошка» на литых ножках: секции с тремя каналами и круглыми коллекторами.
  const n = Math.max(3, Math.round(w / 0.065));
  const foot = h * 0.14;
  for (let i = 0; i < n; i++) k.at([-w / 2 + (w * (i + 0.5)) / n, 0, 0], () => {
    const wide = (w / n) * 0.4;
    for (const y of [foot + 0.03, h - 0.045]) k.ball("main", [0, y, 0], [wide * 1.22, 0.045, d * 0.48], { sides: 28, rows: 16 });
    for (const z of [-0.32, 0, 0.32]) k.lathe("main", [0, foot + 0.03, z * d], [[wide * 0.8, 0], [wide * 0.62, 0.05], [wide * 0.62, h - foot - 0.12], [wide * 0.8, h - foot - 0.075]], { sides: 22 });
    if (i === 0 || i === n - 1) for (const z of [-0.36, 0.36]) k.curve("main", [[0, foot + 0.02, z * d], [0, foot * 0.5, z * d * 1.15], [0, 0.006, z * d * 1.35]], (t) => 0.014 - 0.004 * t + 0.008 * Math.max(0,
      t - 0.8) * 5);
  });
  for (const y of [foot + 0.03, h - 0.045]) k.tube("main", [[-w / 2 - 0.008, y, 0], [w / 2 + 0.008, y, 0]], 0.024, { sides: 28 });
}

const pipes = (upright) => (k, { w, d, h }) => {
  const pitch = upright ? 0.052 : 0.046;
  const n = Math.max(3, Math.round(w / pitch));
  for (let i = 0; i < n; i++) for (const z of upright ? [0] : [-0.3, 0, 0.3]) k.cyl("main", [-w / 2 + (w * (i + 0.5)) / n, 0.035, z * d], 0.0125, h - 0.07, { sides: 22 });
  for (const y of [0.03, h - 0.03]) k.box("main", [0, y - 0.016, 0], [w, 0.032, d * 0.86], 0.014, { steps: 5 });
};
const RADIATORS = {
  panel(k, { w, d, h }, p) {
    k.box("main", [0, 0.03, d * 0.2], [w, h - 0.03, 0.02], 0.004);
    k.box("main", [0, 0.03, -d * 0.24], [w, h - 0.03, 0.018], 0.003);
    const n = Math.round(w / 0.034);
    if (!p.flat) for (let i = 1; i < n; i++) k.box("main", [-w / 2 + (w * i) / n, 0.065, d * 0.2 + 0.0115], [0.014, h - 0.1, 0.007], 0.0034, { steps: 3 });
    for (let i = 0; i < Math.round(w / 0.026); i++) k.box("main", [-w / 2 + 0.013 + i * 0.026, h - 0.004, 0], [0.004, 0.006, d * 0.7], 0.001);
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.002), 0.03, 0], [0.004, h - 0.026, d * 0.72], 0.001);
  },
  tubes: pipes(false),
  vertical: pipes(true),
  iron: radiatorIron,
  electric(k, { w, d, h, z }) {
    k.box("main", [0, 0, 0], [w, h, d * 0.62], 0.008, { steps: 3 });
    for (let i = 0; i < 5; i++) k.box("dark", [0, h - 0.05 + i * 0.008, d * 0.31], [w * 0.92, 0.004, 0.0014], 0.0004);
    for (let i = 0; i < Math.round(w / 0.02); i++) k.box("dark", [-w * 0.46 + (w * 0.92 * i) / (Math.round(w / 0.02) - 1), -0.0004, 0], [0.011, 0.001, d * 0.4], 0);
    k.box("blackglass", [w * 0.38, h * 0.4, d * 0.31], [0.07, 0.11, 0.004], 0.0015); k.box("screen", [w * 0.38, h * 0.4 + 0.062, d * 0.31 + 0.004], [0.05, 0.03, 0.0008], 0);
    for (let i = 0; i < 3; i++) k.cyl("print", [w * 0.38 + (i - 1) * 0.02, h * 0.4 + 0.03, d * 0.31 + 0.004], 0.005, 0.0008, { turn: [90, 0, 0], sides: 18 });
    k.curve("cord", (z > 0.05 ? [[w * 0.44, 0.04, -d * 0.3], [w * 0.5, -0.03, -d * 0.4], [w * 0.62, -0.02, -d * 0.45]]
      : [[w * 0.44, 0.05, -d * 0.3], [w * 0.5, 0.03, -d * 0.4], [w * 0.56, 0.008, -d * 0.43], [w * 0.66, 0.006, -d * 0.45]]), 0.0032, { sides: 9 });
  },
  floor(k, { w, d, h }) {
    k.box("dark", [0, 0.001, 0], [w - 0.002, h * 0.5, d - 0.004], 0.002);
    const n = Math.round(w / 0.018);
    for (let i = 0; i < n; i++) k.box("metal", [-w / 2 + (w * (i + 0.5)) / n, h * 0.5, 0], [0.005, h * 0.5, d - 0.016], 0.001);
    for (const z of [-1, 1]) k.box("metal", [0, 0, z * (d / 2 - 0.004)], [w, h, 0.008], 0.001);
  },
  sections(k, { w, d, h }) {
    const n = Math.max(3, Math.round(w / 0.08));
    for (let i = 0; i < n; i++)
      k.at([-w / 2 + (w * (i + 0.5)) / n, 0.03, 0], () => {
        k.box("main", [0, 0, d * 0.4], [w / n - 0.004, h - 0.04, 0.012], 0.005, { steps: 4 });
        k.box("main", [0, 0.02, 0], [0.026, h - 0.08, d * 0.8], 0.008, { steps: 3 });
        k.box("main", [0, h - 0.075, 0.0], [w / n - 0.006, 0.045, d * 0.86], 0.018, { steps: 5 });
        for (const s of [-1, 1]) k.box("main", [s * (w / n) * 0.3, 0.04, d * 0.1], [0.0035, h - 0.13, d * 0.6], 0.0015);
      });
    for (const y of [0.07, h - 0.06])
      k.tube("main", [[-w / 2 - 0.012, y, 0], [w / 2 + 0.012, y, 0]], 0.018, { sides: 24 });
  },
};
/** Без труб: конвектор в полу и электрический. */
const DRY = new Set(["floor", "electric"]);

export function radiator(k, o, p) {
  // Конвектор в полу ниже ладони: остальным видам нужна обычная высота.
  const size = { ...o, h: p.kind === "floor" ? o.h : Math.max(o.h, 0.28) };
  (RADIATORS[p.kind] ?? RADIATORS.sections)(k, size, p);
  if (!DRY.has(p.kind) && !p.bare && p.feed !== "none") plumbing(k, size, p);
  // Без труб радиатор держат кронштейны в стене.
  else if (!DRY.has(p.kind)) for (const s of [-1, 1]) k.box("metal", [s * size.w * 0.3, size.h * 0.78, -size.d / 4], [0.03, 0.05, size.d / 2], 0.002);
  // Стоящий на полу — на ножках.
  if (!DRY.has(p.kind) && p.kind !== "iron" && o.z === 0) for (const s of [-1, 1]) k.box("main", [s * size.w * 0.34, 0, 0], [0.04, 0.05, Math.min(0.1, size.d * 0.7)], 0.003);
  if (p.cover && p.cover !== "none") cover(k, size, p.cover);
  if (p.towel) towel(k, size, p.kind === "tubes" || p.kind === "vertical" ? size.h - 0.0125 : size.h + 0.004);
}
/** Полотенце, перекинутое через верх. */
function towel(k, { w, d, h }, top) {
  k.sheet("accent", [-w * 0.2, top, 0], (u, v) => { const t = u * 2 - 1; const down = Math.max(0,
    Math.abs(t) - 0.12); return [(v - 0.5) * Math.min(0.42, w * 0.5), -down * h * 0.72,
    Math.sign(t) * Math.min(d / 2 + 0.006, Math.abs(t) * d * 4.2) + 0.004 * Math.sin(v * 14) * Math.min(1, down * 4)]; }, 40, 16, [0.8, 0.4]);
}
/** Как подходят трубы. x — отступ от бока радиатора, up и low — высота подачи и обратки. */
const FEEDS = {
  floor(k, { x, up, low }) {
    k.pipe("pipe", [[x(0), up, 0], [x(0.055), up, 0], [x(0.055), 0.0, 0]], 0.0095, 0.02);
    k.pipe("pipe", [[x(0), low, 0], [x(0.095), low, 0], [x(0.095), 0.0, 0]], 0.0095, 0.02);
    for (const q of [0.055, 0.095]) k.lathe("plate", [x(q), 0, 0], [[0.0095, 0], [0.024, 0], [0.022, 0.006], [0.0095, 0.009]], { sides: 32 });
  },
  riser(k, { x, up, low, h }) {
    k.tube("pipe", [[x(0.16), -0.1, 0], [x(0.16), Math.max(h + 0.5, 1.2), 0]], 0.0135, { sides: 24 });
    for (const y of [up, low]) { k.tube("pipe", [[x(0), y, 0], [x(0.16), y, 0]], 0.0105); k.cyl("steel", [x(0.16), y - 0.02, 0], 0.0185, 0.04, { sides: 26 }); }
    k.tube("pipe", [[x(0.1), low, 0], [x(0.1), up, 0]], 0.0095); for (const y of [up, low]) k.cyl("steel", [x(0.1), y - 0.016, 0], 0.0145, 0.032, { sides: 26 });
  },
  side(k, { x, up, low, d }) {
  for (const y of [up, low]) {
      k.pipe("pipe", [[x(0), y, 0], [x(0.055), y, 0], [x(0.055), y, -d * 0.5 - 0.02]], 0.0095, 0.018);
      k.lathe("plate", [x(0.055), y, -d * 0.5 - 0.018], [[0.0095, 0], [0.026, 0], [0.024, 0.006], [0.0095, 0.01]], { turn: [90, 0, 0], sides: 32 });
    }
  },
};
/** Чем открывают подачу. */
const HEADS = {
  thermo(k) {
    k.lathe("plate", [0, 0, 0], [[0, 0], [0.013, 0], [0.018, 0.008], [0.019, 0.05], [0.014, 0.058], [0, 0.059]], { turn: [90, 0, 0], sides: 36 });
    for (let i = 0; i < 18; i++) k.at([0, 0, 0.03], () => k.box("plate", [0, 0.0175, 0], [0.003, 0.0024, 0.034], 0.0008), { rz: i * 20 });
    k.box("ink", [0, 0.0196, 0.011], [0.0014, 0.0006, 0.007], 0);
  },
  smart(k) {
    k.cyl("steel", [0, 0, 0], 0.013, 0.01, { turn: [90, 0, 0], sides: 26 }); k.cyl("plate", [0, 0, 0.01], 0.024, 0.056, { turn: [90, 0, 0], sides: 52,
    bevel: 0.004 }); k.cyl("screen", [0, 0, 0.0662], 0.018, 0.001, { turn: [90, 0, 0], sides: 40 });
  },
  ball(k) {
    k.cyl("steel", [0, 0, 0], 0.009, 0.018, { turn: [90, 0, 0], sides: 24 }); k.box("pipered", [0, -0.006, 0.02], [0.014, 0.062, 0.004], 0.0015);
  },
  retro(k) {
    k.cyl("steel", [0, 0, 0], 0.007, 0.026, { turn: [90, 0, 0], sides: 22 }); k.lathe("legs", [0, 0, 0.022], [[0, 0], [0.018, 0.002], [0.022, 0.01], [0.018, 0.018], [0,
    0.021]], { turn: [90, 0, 0], sides: 44 });
  },
};
/** Подводка: трубы с гайками, вентиль на подаче, запорный на обратке, перемычка у стояка, кран Маевского. */
function plumbing(k, { w, d, h }, { kind, feed = "side", head = "thermo", left, air }) {
  const low = kind === "iron" ? h * 0.14 + 0.03 : kind === "tubes" || kind === "vertical" ? 0.03 : 0.07;
  const pipes = kind === "tubes" || kind === "vertical";
  const [side, up] = [left ? -1 : 1, kind === "iron" ? h - 0.045 : pipes ? h - 0.03 : h - 0.06];
  const x = (v) => side * (w / 2 + v);
  const nut = (y) => { k.cyl("steel", [x(side > 0 ? 0.004 : 0.018), y, 0], 0.017, 0.014, { turn: [0, 0, -90], sides: 6 }); k.cyl("steel", [x(side > 0 ? 0.02 : 0.032), y, 0], 0.0135, 0.012, { turn: [0, 0, -90],
    sides: 28 }); };
  nut(up); nut(low);
  (FEEDS[feed] ?? FEEDS.side)(k, { x, up, low, d, h });
  const at = [x(0.036), up, 0.006];
  k.cyl("steel", [x(0.036), low, 0.004], 0.011, 0.024, { turn: [90, 0, 0], sides: 6 }); k.cyl("steel", [x(0.036), low, 0.026], 0.0085, 0.008, { turn: [90, 0, 0], sides: 26 });
  if (HEADS[head]) k.at(at, () => HEADS[head](k));
  if (air !== false && kind !== "vertical") { k.cyl("steel", [-x(side > 0 ? 0.012 : 0), up, 0], 0.013, 0.012, { turn: [0, 0, -90], sides: 6 }); k.cyl("steel", [-x(0.008), up, 0.008], 0.0032, 0.01, { turn: [90,
    0, 0], sides: 14 }); }
}
/** Декоративный экран: короб с крышкой и заполнением, крышка с прорезями для тёплого воздуха. */
function cover(k, { w, d, h }, fillKind) {
  const [a, b, z] = [w + 0.2, h + 0.07, d / 2 + 0.05];
  // Экран начинается у той же стены, что и радиатор.
  k.box("metal", [0, b, 0.0375], [a + 0.03, 0.02, d + 0.075], 0.004, { grain: "x" });
  for (const s of [-1, 1]) k.box("metal", [s * (a / 2 - 0.01), 0, 0.03], [0.02, b, d + 0.06], 0.003);
  for (const y of [0, b - 0.06]) k.box("metal", [0, y, z], [a - 0.04, 0.06, 0.018], 0.002);
  const tall = b - 0.1;
  if (fillKind === "slats") for (let i = 0, n = Math.round(a / 0.036); i < n; i++) k.box("metal", [-a / 2 + 0.03 + ((a - 0.06) * (i + 0.5)) / n, 0.04, z], [0.018, tall, 0.014], 0.003, { grain: "y" });
  if (fillKind === "frame") { k.box("cane", [0, 0.04, z], [a - 0.04, tall, 0.004], 0.0005); for (const x of [-1, 0, 1]) k.box("metal", [x * (a / 2 - 0.04), 0.04, z], [0.04, tall, 0.018], 0.002, { grain: "y" }); }
  if (fillKind === "mesh") { const [nx, ny] = [Math.round(a / 0.045), Math.round(tall / 0.045)]; for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) k.box("metal", [-a / 2 + 0.02 + ((a - 0.04) * i) / nx,
    0.04, z + s * 0.002], [0.009, tall, 0.003], 0.0005); for (let j = 0; j <= ny; j++) k.box("metal", [0, 0.04 + (tall * j) / ny - 0.0045, z], [a - 0.04, 0.009, 0.004], 0.0005); }
}

export function conditioner(k, o, p) {
  const { w, d } = o;
  const h = p.kind === "floor" ? Math.max(o.h, 0.6) : o.h;
  if (p.kind === "floor") {
    k.box("main", [0, 0.03, 0], [w, h - 0.03, d], 0.03, { steps: 7 });
    k.legs(w, d, () => k.ball("dark", [0, 0.018, 0], 0.018, { sides: 20, rows: 12 }));
    k.box("dark", [0, h * 0.775, d / 2 - 0.0012], [w * 0.78, 0.125, 0.004], 0.002);
    for (let i = 0; i < 6; i++) k.moves(run({ kind: "turn", axis: "x", angle: 48 }), [0, h * 0.785 + i * 0.02, d / 2 + 0.002], () => k.box("main", [0, 0, 0], [w * 0.75, 0.017, 0.003], 0.001));
    // Нижняя решётка снимается: за ней сетчатый фильтр и рёбра испарителя.
    k.moves({ kind: "slide", shift: [0, 0.02, 0.16] }, [0, h * 0.12, d / 2], () => {
      k.box("main", [0, 0, 0.002], [w * 0.78, h * 0.42, 0.006], 0.003);
      for (let i = 0; i < 12; i++) k.box("dark", [0, h * 0.03 + i * h * 0.031, 0.0052], [w * 0.68, 0.005, 0.0008], 0);
    });
    k.inside(() => {
      k.box("dark", [0, h * 0.13, d / 2 - 0.0005], [w * 0.74, h * 0.4, 0.002], 0);
      for (let i = 0; i < 34; i++) k.box("steel", [-w * 0.35 + (w * 0.7 * i) / 33, h * 0.14, d / 2 + 0.0008], [0.0014, h * 0.38, 0.001], 0);
    });
    return k.box("screen", [0, h * 0.68, d / 2], [0.12, 0.04, 0.003], 0.001);
  }
  if (p.kind === "cassette") {
    k.box("main", [0, 0, 0], [w, 0.03, d], 0.006);
    for (const s of [-1, 1]) {
      k.box("dark", [0, -0.001, s * d * 0.38], [w * 0.62, 0.004, 0.045], 0.0015);
      k.box("dark", [s * w * 0.38, -0.001, 0], [0.045, 0.004, d * 0.62], 0.0015);
      k.moves(run({ kind: "turn", axis: "x", angle: s * 38 }), [0, -0.002, s * d * 0.38 - s * 0.021], () => k.box("main", [0, -0.003, s * 0.021], [w * 0.61, 0.003, 0.042], 0.001));
      k.moves(run({ kind: "turn", axis: "z", angle: -s * 38 }), [s * w * 0.38 - s * 0.021, -0.002, 0], () => k.box("main", [s * 0.021, -0.003, 0], [0.042, 0.003, d * 0.61], 0.001));
    }
    // Средняя решётка откидывается, как при чистке фильтра.
    k.moves({ kind: "turn", axis: "x", angle: 82 }, [0, -0.002, -d * 0.29], () => {
      for (let i = -7; i <= 7; i++) k.box("plate", [i * w * 0.036, 0, d * 0.29], [0.006, 0.005, d * 0.56], 0.001);
      for (const z of [0.01, 0.57]) k.box("plate", [0, 0, d * z], [w * 0.52, 0.005, 0.008], 0.001);
    });
    k.inside(() => k.box("mesh", [0, -0.001, 0], [w * 0.52, 0.001, d * 0.56], 0));
    return k.box("main", [0, 0.03, 0], [w * 0.86, h - 0.03, d * 0.86], 0.004);
  }
  if (p.kind === "outdoor") {
    k.box("main", [0, 0.04, 0], [w, h - 0.04, d], 0.008);
    for (const s of [-1, 1]) k.box("dark", [s * w * 0.32, 0, 0], [0.05, 0.04, d + 0.03], 0.003);
    k.cyl("dark", [-w * 0.13, h * 0.52, d / 2 - 0.006], h * 0.38, 0.008, { turn: [90, 0, 0], sides: 72 });
    k.moves(run({ kind: "spin", axis: "z", speed: 15 }), [-w * 0.13, h * 0.52, d / 2 + 0.0035], () => {
      k.cyl("black", [0, 0, -0.001], h * 0.07, 0.002, { turn: [90, 0, 0], sides: 32 });
      for (let i = 0; i < 3; i++) k.at([0, 0, 0], () => k.box("black", [0, h * 0.05, 0], [h * 0.17, h * 0.3, 0.0016], 0.0006), { rz: i * 120 });
    });
    for (let i = 1; i < 9; i++)
      k.tube("main", ellipse(h * 0.042 * i, h * 0.042 * i, 56).map(([x, y]) => [x - w * 0.13, y + h * 0.52, d / 2 + 0.006]), 0.0018, { closed: true, sides: 6 });
    for (let i = 0; i < 10; i++)
      k.at(
        [-w * 0.13, h * 0.52, d / 2 + 0.006],
        () =>
          k.tube("main", [[0, h * 0.04, 0], [0, h * 0.38, 0]], 0.0018, { sides: 6 }),
        { rz: i * 36 },
      );
    return k;
  }
  k.sheet(
    "main",
    [0, 0, 0],
    (u, v) => {
      const a = (u - 0.5) * Math.PI;
      return [(v - 0.5) * w, h * 0.5 + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.42 * h * 0.5, -d / 2 + Math.abs(Math.cos(a)) ** 0.42 * d * (0.94 + 0.06 * u)];
    },
    36,
    2,
    [0.6, w],
  );
  for (const s of [-1, 1])
    k.sheet(
      "main",
      [0, 0, 0],
      (u, v) => {
        const a = (u - 0.5) * Math.PI;
        return [s * (w / 2 + 0.004 * Math.sin(v * Math.PI)), h * 0.5 + (Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.42 * h) / 2, -d / 2 + v * Math.abs(Math.cos(a)) ** 0.42 * d * (0.94 + 0.06 * u)];
      },
      36,
      5,
      [0.6, d],
    );
  k.box("dark", [0, 0.004, d * 0.22], [w * 0.86, 0.028, d * 0.5], 0.008);
  k.moves(run({ kind: "turn", axis: "x", angle: 46 }), [0, 0.03, d * 0.42], () => k.box("main", [0, -0.012, 0], [w * 0.86, 0.006, 0.07], 0.0025, { turn: [10, 0, 0] }));
  // Лицевая панель поднимается, за ней сетчатые фильтры и теплообменник.
  k.moves({ kind: "turn", axis: "x", angle: -62 }, [0, h * 0.93, d * 0.44], () => k.box("main", [0, -h * 0.64, 0.012], [w * 0.96, h * 0.64, 0.006], 0.003));
  for (const s of [-1, 1]) k.box("main", [s * w * 0.38, h * 0.9, d * 0.39], [0.03, 0.022, d * 0.18], 0.003);
  k.inside(() => {
    for (const s of [-1, 1]) k.box("mesh", [s * w * 0.235, h * 0.3, d * 0.5 - 0.006], [w * 0.45, h * 0.6, 0.002], 0.0005);
    for (let i = 0; i < 40; i++) k.box("steel", [-w * 0.46 + (w * 0.92 * i) / 39, h * 0.3, d * 0.5 - 0.0095], [0.0015, h * 0.6, 0.004], 0);
  });
  k.box("dark", [0, h * 0.26, d / 2 - 0.008], [w * 0.985, 0.0016, 0.006], 0.0005);
  k.box("screen", [w * 0.36, h * 0.5, d / 2 - 0.0035], [0.055, 0.022, 0.001], 0.0004);
  return k;
}

export function fan(k, o, p) {
  const { w, h } = o;
  const blades = p.n ?? 5;
  if (p.kind === "ceiling") {
    k.cyl("metal", [0, h - 0.04, 0], 0.07, 0.04);
    k.cyl("metal", [0, 0.1, 0], 0.012, h - 0.12);
    k.lathe("metal", [0, 0.02, 0], [[0, 0], [0.07, 0.004], [0.11, 0.035], [0.1, 0.075], [0.03, 0.1], [0.011, 0.1]], { sides: 56 });
    if (p.lamp !== false) k.ball("glow", [0, 0.04, 0], [0.09, 0.05, 0.09], { to: 0.5, sides: 48 });
    if (p.chain) k.press([0, 1, 0], () => { for (const s of [-1, 1]) { k.tube("metal", [[s * 0.05, 0.0, 0.04], [s * 0.05, -0.22, 0.04]], 0.0012, { sides: 5 }); k.ball("legs", [s * 0.05, -0.23, 0.04], 0.011, {
      sides: 16 }); } });
    k.moves(run({ kind: "spin", axis: "y", speed: 5 }), [0, 0, 0], () => { for (let i = 0; i < blades; i++)
      k.at(
        [0, 0.058, 0],
        () =>
          k.sheet(
            "legs",
            [0, 0, 0],
            (u, v) => {
              const x = 0.09 + u * (w / 2 - 0.09);
              const q = 0.055 + 0.03 * Math.sin(u * 2.4);
              return [x, (v - 0.5) * 0.026, (v - 0.5) * 2 * q * Math.min(1, (1 - u) * 14 + 0.15) ** 0.5];
            },
            26,
            5,
            [w / 2, 0.15],
          ),
        { ry: (i * 360) / blades },
      ); });
    return p.lamp === false ? k : k.light([0, -0.04, 0], { power: 900, kelvin: 3000 });
  }
  k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.36, 0], [w * 0.36, 0.01], [w * 0.1, 0.028], [0.015, 0.05], [0.013, h - w * 0.5]], { sides: 56 });
  k.at([0, h - w / 2, 0], () => {
    k.cyl("main", [0, 0, -0.1], 0.052, 0.12, { turn: [90, 0, 0], bevel: 0.016 });
    k.cyl("main", [0, 0.05, -0.05], 0.009, 0.02, { sides: 20 }); k.at([0, -w / 2 + 0.0, 0], () => { if (p.panel !== false) { k.box("main", [0, 0, 0.01], [0.075, 0.12, 0.05], 0.012, {
      steps: 4 }); for (let i = 0; i < 4; i++) k.box("dark", [(i - 1.5) * 0.015, 0.03, 0.0352], [0.011, 0.02, 0.004], 0.001); k.box("screen", [0, 0.07, 0.0352], [0.045, 0.02, 0.0012], 0); } });
    for (const z of [-0.02, 0.07]) {
      for (let i = 0; i < 40; i++)
        k.at(
          [0, 0, z],
          () =>
            k.curve("metal", [[0.04, 0, 0.012], [w * 0.3, 0, 0.012], [w * 0.49, 0, z > 0 ? -0.03 : 0.03]], 0.0009, { steps: 4, sides: 5 }),
          { rz: i * 9 },
        );
      for (const q of [0.12, 0.3, 0.49])
        k.tube("metal", ellipse(w * q, w * q, 60).map(([x, y]) => [x, y, z + (q > 0.4 ? (z > 0 ? -0.03 : 0.03) : 0.012)]), 0.0017, { closed: true, sides: 6 });
    }
    k.moves(run({ kind: "spin", axis: "z", speed: 14 }), [0, 0, 0], () => { for (let i = 0; i < blades; i++)
      k.at([0, 0, 0.03], () => k.sheet("legs", [0, 0, 0], (u, v) => [(v - 0.5) * w * 0.26 * Math.sin(0.5 + u * 2.3), 0.03 + u * w * 0.38, (v - 0.5) * 0.045], 14, 6, [0.2, 0.1]), { rz: (i * 360) / blades }); });
    k.cyl("metal", [0, 0, 0.02], 0.034, 0.055, { turn: [90, 0, 0] });
  });
  return k;
}

export function appliancebox(k, o, p) {
  // очиститель, увлажнитель, осушитель, пылесос
  const { w, d, h } = o;
  if (p.kind === "vacuum") {
    if (p.dock !== false) { k.box("plate", [0, 0.6, -0.12], [0.09, 0.28, 0.02], 0.006); k.box("dark", [0, 0.72, -0.09], [0.05, 0.06, 0.05], 0.01); k.curve("cord", [[0, 0.6, -0.12], [0.02, 0.2, -0.125], [0.03,
      0.004, -0.12]], 0.0024); }
    k.box("screen", [0, h - 0.088, -0.06], [0.04, 0.0014, 0.018], 0); k.box("accent", [0, h - 0.24, 0.05], [0.012, 0.03, 0.014], 0.004);
    k.cyl("main", [0, 0.24, 0], 0.024, h - 0.36, {});
    k.box("main", [0, 0, 0.06], [w, 0.06, 0.16], 0.02, { steps: 5 });
    k.cyl("accent", [0, 0.03, -0.0], 0.026, 0.24);
    // Прозрачный контейнер снимается, внутри сетка и фильтр.
    k.cyl("main", [0, h - 0.17, -0.06], 0.055, 0.08, { bevel: 0.014 });
    k.moves({ kind: "slide", shift: [0, -0.02, -0.16] }, [0, h - 0.33, -0.06], () => {
      k.cyl("smoke", [0, 0, 0], 0.053, 0.158, { bevel: 0.006 });
      k.cyl("metal", [0, 0.002, 0], 0.024, 0.138);
      for (let i = 0; i < 12; i++) k.at([0, 0, 0], () => k.box("paper", [0, 0.128, 0.026], [0.003, 0.026, 0.02], 0), { ry: i * 30 });
    });
    k.moves(run({ kind: "spin", axis: "x", speed: 14 }), [0, 0.026, 0.13], () => k.cyl("accent", [-w * 0.46, 0, 0], 0.018, w * 0.92, { turn: [0, 0, -90], sides: 6 }));
    k.curve("dark", [[0, h - 0.34, 0], [0, h - 0.2, 0.09], [0, h - 0.04, 0.06], [0, h - 0.06, -0.05]], 0.016);
    return k;
  }
  if (p.kind === "humidifier") {
    if (p.night) k.moves(run({ kind: "show" }), [0, 0, 0], () => k.lathe("glow", [0, h * 0.395, 0], [[w * 0.502, 0], [w * 0.505, 0.006], [w * 0.502, 0.012]], { sides: 72 }));
    if (p.oil) k.moves({ kind: "slide", shift: [0, 0, 0.08] }, [0, h * 0.03, w * 0.42], () => k.box("dark", [0, 0, -0.045], [0.06, 0.024, 0.12], 0.006));
    k.lathe(
      "main",
      [0, 0, 0],
      [[0, 0], [w * 0.42, 0], [w * 0.48, 0.02], [w * 0.5, h * 0.4], [w * 0.49, h * 0.4], [w * 0.46, h * 0.1], [0, h * 0.09]],
      { sides: 72 },
    );
    // Верх снимается, под ним бак с водой; при работе идёт пар.
    k.moves({ kind: "slide", shift: [0, h * 0.62, 0] }, [0, 0, 0], () => k.lathe("main", [0, 0, 0], [[w * 0.485, h * 0.4], [w * 0.5, h * 0.4], [w * 0.42, h * 0.84], [w * 0.14, h * 0.98], [0.012, h], [0.01,
      h * 0.97]], { sides: 72 }));
    k.inside(() => { k.cyl("water", [0, h * 0.1, 0], w * 0.455, h * 0.22, { sides: 56 }); k.cyl("metal", [0, h * 0.1, 0], 0.016, h * 0.24); });
    k.moves(run({ kind: "show" }), [0, h, 0], () => { for (let i = 0; i < 5; i++) k.ball("smoke", [Math.sin(i * 1.7) * 0.012 * i, 0.02 + i * 0.035, 0.006 * i], 0.01 + i * 0.006, { sides: 16, rows: 10 }); });
    return k.cyl("screen", [0, h * 0.16, w * 0.478], 0.018, 0.003, { turn: [90, 0, 0] });
  }
  k.box("main", [0, 0.012, 0], [w, h - 0.012, d], Math.min(w, d) * 0.24, { steps: 9 });
  for (let i = 0; i < Math.round((h * 0.5) / 0.012); i++) k.box("dark", [0, h * 0.12 + i * 0.012, d / 2 - 0.001], [w * 0.5, 0.0045, 0.004], 0.0015);
  k.cyl("screen", [0, h - 0.001, 0], Math.min(w, d) * 0.2, 0.002, { sides: 48 });
  return k;
}

export function breezer(k, o, p) {
  if (p.controls !== false) for (let i = 0; i < 4; i++) k.cyl("print", [(i - 1.5) * 0.03, o.h * 0.76, o.d / 2 - 0.0006], 0.0055, 0.002, { turn: [90, 0, 0], sides: 18 });
  if (p.grille === "side") for (const s of [-1, 1]) for (let i = 0; i < 14; i++) k.box("dark", [s * (o.w / 2 - 0.0004), o.h * 0.3 + i * 0.016, 0], [0.002, 0.007, o.d * 0.5], 0.001);
  if (p.lamp) k.moves(run({ kind: "show" }), [0, 0, 0], () => k.box("glowblue", [0, o.h * 0.9, o.d / 2 - 0.0006], [o.w * 0.5, 0.004, 0.002], 0.001));
  if (p.duct) { k.cyl("steel", [0, o.h * 0.5, -o.d / 2 - 0.12], 0.066, 0.12, { turn: [90, 0, 0], sides: 48 }); }
  k.box("main", [0, 0, 0], [o.w, o.h, o.d], 0.024, { steps: 7 });
  k.box("dark", [0, o.h - 0.002, 0], [o.w * 0.7, 0.004, o.d * 0.3], 0.001);
  // Передняя панель снимается: гармошка тонкого фильтра, угольный фильтр и вентилятор.
  k.inside(() => {
    k.box("dark", [0, o.h * 0.08, o.d / 2 + 0.0002], [o.w * 0.86, o.h * 0.64, 0.001], 0);
    for (let i = 0; i < 26; i++) k.box("paper", [-o.w * 0.4 + (o.w * 0.8 * i) / 25, o.h * 0.38, o.d / 2 + 0.001], [0.003, o.h * 0.32, 0.002], 0);
    k.tube("steel", ellipse(o.w * 0.2, o.w * 0.2, 48).map(([x, y]) => [x, y + o.h * 0.22, o.d / 2 + 0.002]), 0.002, { closed: true });
  });
  k.moves(run({ kind: "spin", axis: "z", speed: 13 }), [0, o.h * 0.22, o.d / 2 + 0.0016], () => { for (let i = 0; i < 6; i++) k.at([0, 0, 0], () => k.box("black", [0, o.w * 0.04, 0], [o.w * 0.06, o.w * 0.14,
    0.001], 0), { rz: i * 60 }); });
  k.moves({ kind: "slide", shift: [0, 0, 0.2] }, [0, o.h * 0.05, o.d / 2 + 0.004], () => k.box("main", [0, 0, 0.003], [o.w * 0.92, o.h * 0.7, 0.006], 0.003));
  k.box("screen", [0, o.h * 0.8, o.d / 2], [0.07, 0.02, 0.002], 0.0006);
}
