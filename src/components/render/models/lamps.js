/** Настольные лампы, бра и гирлянды. */
import { bulb, cordset, finial, holder, ring, shade, socket } from "./lampparts.js";

/** Подставки настольной лампы под абажур: профили [радиус, высота] в долях радиуса и высоты лампы. */
const BODIES = {
  stem: { slot: "metal", line: [[0, 0], [0.5, 0], [0.505, 0.004], [0.49, 0.02], [0.44, 0.03], [0.1, 0.045], [0.085, 0.07], [0.085, 0.5]] },
  ceramic: { slot: "main", smooth: 6, line: [[0, 0], [0.4, 0], [0.42, 0.012], [0.6, 0.16], [0.62, 0.26], [0.42, 0.42], [0.14, 0.49], [0.12, 0.5]] },
  gourd: { slot: "main", smooth: 6, line: [[0, 0], [0.36, 0], [0.38, 0.014], [0.58, 0.11], [0.56, 0.2], [0.3, 0.275], [0.36, 0.34], [0.38, 0.39], [0.2, 0.47], [0.13, 0.5]] },
  turned: { slot: "legs", smooth: 3, line: [[0, 0], [0.5, 0], [0.5, 0.02], [0.44, 0.045], [0.2, 0.06], [0.3, 0.1], [0.3, 0.14], [0.16, 0.18], [0.2, 0.3], [0.28, 0.4], [0.16, 0.46], [0.22, 0.48], [0.1, 0.5]] },
  column: { slot: "main", line: [[0, 0], [0.42, 0], [0.42, 0.03], [0.26, 0.035], [0.26, 0.46], [0.34, 0.465], [0.34, 0.5], [0, 0.5]] },
  bottle: { slot: "clearware", smooth: 5, line: [[0, 0.004], [0.46, 0.004], [0.54, 0.03], [0.55, 0.28], [0.42, 0.38], [0.17, 0.44], [0.15, 0.5]] },
};
const SHADES = { drum: [0.98, 0.98], empire: [1, 0.72], cone: [1, 0.46], coolie: [1, 0.24] };
/** Абажур, лампа в патроне и навершие над подставкой. */
function dressed(k, r, h, p) {
  const [low, high] = (SHADES[p.shape] ?? SHADES.empire).map((v) => v * r);
  const [from, tall] = [h * 0.52, h * 0.445];
  const y = h * 0.74;
  k.cyl("metal", [0, h * 0.49, 0], 0.0075, h * 0.03 + 0.012);
  k.lathe("metal", [0, h * 0.495, 0], [[0, 0], [r * 0.16, 0], [r * 0.16, 0.003], [r * 0.09, 0.008], [0, 0.009]], { sides: 36 });
  socket(k, [0, y, 0], 0.026, h * 0.5 + 0.012);
  bulb(k, [0, y, 0], 0.026, { type: p.bulb, up: true });
  // Дуга-«арфа» обходит лампу и держит абажур за верхнее кольцо.
  const [a, b, wide] = [h * 0.52, from + tall - 0.012, 0.045];
  for (const s of [-1, 1]) k.curve("metal", [[s * 0.018, a, 0], [s * wide, a + (b - a) * 0.3, 0], [s * wide * 0.95, a + (b - a) * 0.66, 0], [0, b, 0]], 0.0017, { sides: 7 });
  shade(k, "shade", from, low, high, tall, { hold: tall - 0.012, skin: p.skin });
  finial(k, b);
}

/** Подставка из трёх ножек. */
function tripod(k, r, h) {
  for (let i = 0; i < 3; i++) k.at([0, 0, 0], () => k.tube("legs", [[r * 0.62, 0, 0], [0.012, h * 0.49, 0]], (t) => 0.0085 - 0.0025 * t, { sides: 16 }), { ry: i * 120 + 90 });
  k.lathe("metal", [0, h * 0.45, 0], [[0, 0], [0.022, 0.002], [0.024, 0.018], [0.012, h * 0.05]], { sides: 32 });
}

const TABLE = {
  /** Рабочая: два звена с пружинами и противовесом, плафон на шарнире. */
  desk(k, { r, h }) {
    const x0 = -r * 0.4;
    k.lathe("main", [x0, 0, 0], [[0, 0], [0.08, 0], [0.082, 0.004], [0.079, 0.018], [0.03, 0.023], [0, 0.023]], { sides: 56 });
    k.cyl("metal", [x0, 0.02, 0], 0.011, 0.018, { sides: 24 });
    const joint = [[x0, 0.045, 0], [-r * 0.8, h * 0.52, 0], [r * 0.1, h * 0.93, 0]];
    for (const [i, [a, b]] of [[joint[0], joint[1]], [joint[1], joint[2]]].entries()) {
      for (const z of [-0.012, 0.012]) k.tube("metal", [[a[0], a[1], z], [b[0], b[1], z]], 0.0036, { sides: 10 });
      // Пружина вдоль звена.
      const n = 60;
      const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      k.tube("steel", Array.from({ length: n }, (_, j) => {
        const [x, y] = at(0.1 + (i ? 0.45 : 0.4) * (j / (n - 1)));
        return [x + Math.cos(j * 1.2) * 0.0042, y, Math.sin(j * 1.2) * 0.0042];
      }), 0.0009, { sides: 5 });
    }
    for (const q of joint) {
      k.cyl("metal", [q[0], q[1], -0.019], 0.0125, 0.038, { turn: [90, 0, 0], sides: 28 });
      k.cyl("dark", [q[0], q[1], 0.019], 0.0095, 0.011, { turn: [90, 0, 0], sides: 10 });
    }
    k.at([r * 0.16, h * 0.9, 0], () => {
      k.lathe("main", [0, -0.1, 0], [[0.075, 0], [0.072, 0.012], [0.062, 0.04], [0.034, 0.08], [0.021, 0.1], [0.021, 0.135], [0.012, 0.14], [0, 0.14]], { sides: 56, smooth: 3 });
      k.lathe("inside", [0, -0.1, 0], [[0.02, 0.092], [0.0325, 0.079], [0.0605, 0.039], [0.0705, 0.011], [0.0735, 0.0005]], { sides: 56 });
      for (let i = 0; i < 5; i++) k.at([0, 0, 0], () => k.box("dark", [0, 0.012, 0.0205], [0.003, 0.016, 0.0015], 0.0005), { ry: i * 24 - 48 });
      bulb(k, [0, -0.066, 0], 0.026);
      holder(k, [0, -0.02, 0], 0.03, 0.0135);
    }, { rz: 28 });
    return [r * 0.35, h * 0.72, 0];
  },
  mushroom(k, { r, h }) {
    k.lathe("main", [0, 0, 0], [[0, 0], [r * 0.56, 0], [r * 0.57, 0.006], [r * 0.5, h * 0.07], [r * 0.32, h * 0.2], [r * 0.24, h * 0.46], [r * 0.27, h * 0.56], [r * 0.34, h * 0.6]], { sides: 64, smooth: 4 });
    k.ball("shade", [0, h * 0.55, 0], [r, h * 0.45, r], { from: 0.5, to: 1, sides: 72, rows: 24 });
    k.tube("metal", ring(r - 0.001, h * 0.55), 0.0024, { closed: true, sides: 8 });
    k.cyl("glow", [0, h * 0.557, 0], r - 0.003, 0.003, { sides: 64 });
    k.cyl("steel", [0, h - 0.002, 0], 0.007, 0.005, { sides: 20 });
  },
  globe(k, { r, h }) {
    const neck = h - 2 * r * 0.92;
    k.lathe("metal", [0, 0, 0], [[0, 0], [r * 0.6, 0], [r * 0.605, 0.003], [r * 0.59, 0.01], [r * 0.3, 0.016], [r * 0.24, 0.03], [r * 0.24, neck - 0.012], [r * 0.4, neck], [r * 0.42, neck + 0.01], [r * 0.38,
      neck + 0.012]], { sides: 56 });
    k.ball("glow", [0, h - r * 0.96, 0], r * 0.96, { sides: 60, rows: 38 });
  },
  /** Банкирская: стеклянный плафон-лоток на латунной стойке, выключатель с цепочкой. */
  banker(k, { r, h, w }) {
    k.slab("metal", [0, 0, 0], ring(r * 0.62, 0, 48, r * 0.4).map(([x, , z]) => [x, z]), 0.018, { r: 0.006 });
    k.tube("metal", [[0, h * 0.7, 0], [0, h * 0.98, 0]], 0.004, { sides: 14 }); k.lathe("metal", [0, h * 0.965, 0], [[0, 0], [0.012, 0], [0.008, h * 0.03], [0, h * 0.034]], { sides: 24 }); k.lathe("metal", [0,
      0.017, 0], [[0.022, 0], [0.012, 0.012], [0.0085, 0.03], [0.0085, h * 0.62], [0.014, h * 0.63], [0.0085, h * 0.66], [0.0085, h * 0.72]], { sides: 28 });
    const [y, rx] = [h * 0.74, r * 0.5];
    k.sheet("main", [0, 0, 0], (u, v) => {
      const a = (v - 0.5) * Math.PI * 1.06;
      const end = 1 - 0.16 * Math.abs(2 * u - 1) ** 6;
      return [(u - 0.5) * w * 0.96, y + Math.cos(a) * h * 0.25 * end, Math.sin(a) * rx * end + rx * 0.12];
    }, 24, 26, [w, 0.3]);
    for (const s of [-1, 1]) k.pipe("metal", [[0, y - 0.012, 0], [s * w * 0.4, y - 0.012, 0], [s * w * 0.46, y + h * 0.1, 0]], 0.0042, 0.02);
    for (const s of [-1, 1]) k.ball("metal", [s * w * 0.482, y + h * 0.1, rx * 0.12], 0.009, { sides: 18, rows: 12 });
    k.at([0, y + h * 0.06, 0], () => bulb(k, [0, 0, 0], 0.02, { type: "tube" }), { rz: 90 });
    for (let i = 0; i < 17; i++) k.ball("metal", [0.032, y - 0.012 - i * 0.0056, 0.004], 0.0021, { sides: 8, rows: 6 });
    k.ball("metal", [0.032, y - 0.104, 0.004], 0.005, { sides: 14, rows: 10 });
    return [0, y - 0.03, 0];
  },
  /** Лофт: лампа Эдисона в проволочной клетке на деревянном бруске. */
  cage(k, { r, h, w }) {
    k.box("legs", [0, 0, 0], [w * 0.8, 0.045, w * 0.56], 0.004, { grain: "x" });
    k.cyl("dark", [w * 0.24, 0.045, 0], 0.012, 0.006, { sides: 28 });
    k.box("steel", [w * 0.24, 0.05, 0], [0.003, 0.013, 0.004], 0.001);
    const [low, q] = [0.1, Math.min(r * 0.62, 0.075)];
    k.lathe("metal", [0, 0.045, 0], [[0.03, 0], [0.03, 0.006], [0.019, 0.008], [0.019, low - 0.045], [0.0145, low - 0.045], [0.0135, 0.034], [0, 0.034]], { sides: 36 });
    bulb(k, [0, low + 0.054, 0], 0.031, { type: "edison", up: true });
    k.tube("steel", [[0, 0.075, 0], [0, low + 0.05, 0]], 0.0011, { sides: 8 });
    const line = [[0.022, low], [q, low + (h - low) * 0.34], [q * 0.94, low + (h - low) * 0.7], [0.012, h]];
    for (let i = 0; i < 8; i++) k.at([0, 0, 0], () => k.curve("metal", line.map(([x, y]) => [x, y, 0]), 0.0016, { sides: 6 }), { ry: i * 45 });
    for (const [x, y] of [line[1], line[2]]) k.tube("metal", ring(x + 0.0015, y), 0.0016, { closed: true, sides: 6 });
    return [0, h * 0.5, 0];
  },
  /** Переносная на аккумуляторе: сенсор сверху, гнездо зарядки сзади. */
  portable(k, { r, h }) {
    k.lathe("main", [0, 0, 0], [[0, 0], [r * 0.7, 0], [r * 0.71, 0.004], [r * 0.7, 0.016], [0.012, 0.02], [0.0085, 0.03], [0.0085, h * 0.86]], { sides: 64 });
    k.lathe("main", [0, h * 0.78, 0], [[r, 0], [r * 0.98, 0.012], [r * 0.5, h * 0.19], [r * 0.3, h * 0.216], [0, h * 0.22]], { sides: 72, smooth: 4 });
    k.cyl("glow", [0, h * 0.776, 0], r * 0.93, 0.004, { sides: 64 });
    k.tube("steel", ring(0.011, h - 0.0005), 0.0011, { closed: true, sides: 8 });
    k.box("dark", [0, 0.005, -r * 0.7], [0.0095, 0.004, 0.003], 0.0012);
    return [0, h * 0.7, 0];
  },
  /** Соляной камень с патроном внутри. */
  salt(k, { r, h, w }) {
    k.cyl("legs", [0, 0, 0], r * 0.8, 0.024, { sides: 56, bevel: 0.003 });
    k.sheet("glow", [0, 0, 0], (u, v) => {
      const a = v * TAU;
      const rough = 1 + 0.07 * Math.sin(a * 3 + u * 7) + 0.05 * Math.sin(a * 7 - u * 11) + 0.03 * Math.sin(a * 13 + u * 19);
      const q = Math.sin(Math.PI * (0.18 + u * 0.82)) ** 0.62 * r * 0.86 * rough;
      return [Math.cos(a) * q, 0.022 + (h - 0.022) * u, Math.sin(a) * q * 0.9];
    }, 26, 40, [h, w * 3]);
    return [0, h * 0.5, 0];
  },
};
const TAU = Math.PI * 2;

export function tablelamp(k, o, p) {
  const r = o.w / 2;
  const own = TABLE[p.kind];
  let at = own?.(k, { ...o, r }, p);
  if (!own) {
    if (p.kind === "tripod") tripod(k, r, o.h);
    else {
      const body = BODIES[p.kind] ?? BODIES.stem;
      k.lathe(body.slot, [0, 0, 0], body.line.map(([a, b]) => [a * r, b * o.h]), { sides: 60, smooth: body.smooth ?? 0 });
      k.cyl("dark", [0, -0.0005, 0], r * 0.38, 0.0015, { sides: 40 });
      if (p.kind === "bottle") k.cyl("cord", [0, 0.006, 0], 0.003, o.h * 0.48, { sides: 8 });
    }
    dressed(k, r, o.h, p);
  }
  at ??= [0, o.h * 0.72, 0];
  if (p.kind !== "portable" && !p.nocord) cordset(k, -r * (p.kind === "desk" ? 0.4 : 0.42), r * 0.62 + 0.05);
  k.light(at, { power: p.lm ?? 420, kelvin: p.k ?? 2700 });
}

const TABLETOP = (z, r = 0.05) => [[0, 0], [r, 0], [r + 0.0015, 0.002], [r, 0.009], [r * 0.4, 0.015], [0.009, 0.02], [0.009, z]];
/** Основание бра на стене, лицом к +z: чаша с двумя винтами. */
function rose(k, y, z, r = 0.05) {
  k.lathe("metal", [0, y, z], TABLETOP(0.034, r), { turn: [90, 0, 0], sides: 48 });
  for (const s of [-1, 1]) k.cyl("steel", [s * r * 0.72, y, z + 0.0105], 0.0032, 0.002, { turn: [90, 0, 0], sides: 14 });
}
/** Шнурок-выключатель с шариком. */
const pull = (k, [x, y, z]) => {
  k.tube("cord", [[x, y, z], [x, y - 0.09, z + 0.002]], 0.0009, { sides: 5 });
  k.ball("metal", [x, y - 0.096, z + 0.002], [0.0055, 0.008, 0.0055], { sides: 14, rows: 10 });
};
const WALL = {
  updown(k, { w, d, h, z }) {
    const r = Math.min(w, d) * 0.42;
    k.lathe("main", [0, 0, 0], [[r - 0.003, 0.014], [r - 0.003, 0], [r, 0], [r, h], [r - 0.003, h], [r - 0.003, h - 0.014]], { sides: 64 });
    for (const y of [0.012, h - 0.015]) k.cyl("glow", [0, y, 0], r - 0.004, 0.003, { sides: 48 });
    k.box("main", [0, h * 0.35, z + d * 0.12], [w * 0.5, h * 0.3, d * 0.24], 0.004);
    for (const s of [-1, 1]) k.cyl("steel", [s * w * 0.255, h * 0.5, z + 0.014], 0.003, 0.002, { turn: [0, 0, -s * 90], sides: 12 });
  },
  globe(k, { w, h, z }) {
    const r = Math.min(w * 0.44, h * 0.34);
    const cup = h - r * 1.85 - 0.026;
    const y = Math.max(0.02, cup - h * 0.05);
    rose(k, y, z, Math.min(0.05, w * 0.3));
    k.pipe("metal", [[0, y, z + 0.018], [0, y, 0.01], [0, cup + 0.004, 0.01]], 0.0068, 0.02);
    k.lathe("metal", [0, cup, 0.01], [[0.004, 0], [r * 0.45, 0.012], [r * 0.52, 0.03], [r * 0.45, 0.03]], { sides: 36 });
    k.ball("glow", [0, h - r, 0.01], r, { sides: 52, rows: 34 });
  },
  bar(k, { w, d, h, z }) {
    k.box("metal", [0, h * 0.3, z + 0.012], [0.12, h * 0.4, 0.024], 0.004);
    k.box("metal", [0, h * 0.42, -0.01], [0.03, 0.014, d - 0.02], 0.003);
    k.box("metal", [0, h * 0.42 - 0.018, d / 2 - 0.02], [w, 0.03, 0.03], 0.004);
    k.box("glow", [0, h * 0.42 - 0.021, d / 2 - 0.02], [w - 0.014, 0.008, 0.022], 0.002);
    for (const s of [-1, 1]) k.box("dark", [s * (w / 2 + 0.0005), h * 0.42 - 0.015, d / 2 - 0.02], [0.002, 0.024, 0.024], 0.0008);
  },
  swing(k, { w, d, h, z }, p) {
    k.box("metal", [0, h * 0.2, z + 0.012], [0.07, 0.2, 0.024], 0.006);
    k.cyl("steel", [0, h * 0.2 + 0.03, z + 0.024], 0.006, 0.005, { turn: [90, 0, 0], sides: 20 });
    const [a, b, c] = [[0, h * 0.42, z + 0.028], [w * 0.2, h * 0.42, -d * 0.05], [0, h * 0.42, d * 0.24]];
    // Рука поворачивается на двух шарнирах.
    for (const [q, s] of [[a, b], [b, c]]) k.tube("metal", [q, s], 0.0062, { sides: 16 });
    for (const q of [a, b, c]) k.cyl("metal", [q[0], q[1] - 0.014, q[2]], 0.0098, 0.028, { sides: 24, bevel: 0.002 });
    k.at([0, h * 0.3, d * 0.26], () => {
      shade(k, "shade", 0, w * 0.4, w * 0.28, h * 0.6, { hold: h * 0.12, skin: p.skin });
      bulb(k, [0, h * 0.28, 0], 0.022, { up: true, type: p.bulb });
      holder(k, [0, h * 0.115, 0], h * 0.28 - 0.034, 0.012);
    });
  },
  /** Гибкое для чтения: гусиная шея и узкий плафон. */
  reading(k, { w, d, h, z }) {
    k.box("metal", [0, h * 0.1, z + 0.009], [0.055, 0.1, 0.018], 0.004);
    k.box("plate", [0, h * 0.1 + 0.02, z + 0.0185], [0.014, 0.022, 0.004], 0.002);
    const path = [[0, h * 0.1 + 0.08, z + 0.02], [0, h * 0.62, z + 0.045], [w * 0.1, h * 0.94, -d * 0.05], [w * 0.12, h * 0.86, d * 0.24]];
    k.curve("metal", path, (t) => 0.0052 + 0.0006 * Math.sin(t * 420), { steps: 60, sides: 12 });
    k.at(path[3], () => {
      k.lathe("metal", [0, -0.062, 0], [[0.022, 0], [0.023, 0.002], [0.022, 0.044], [0.008, 0.062], [0, 0.063]], { sides: 36 });
      k.cyl("glow", [0, -0.06, 0], 0.0205, 0.003, { sides: 32 });
    }, { rx: -32 });
    return [w * 0.12, h * 0.68, d * 0.32];
  },
  /** Две свечи под абажурами. */
  candles(k, { w, h, z }, p) {
    rose(k, h * 0.3, z, 0.055);
    for (const s of [-1, 1]) {
      k.curve("metal", [[0, h * 0.3, z + 0.025], [s * w * 0.14, h * 0.18, z * 0.2], [s * w * 0.29, h * 0.2, 0.01], [s * w * 0.29, h * 0.36, 0.01]], 0.0055, { steps: 10 });
      k.at([s * w * 0.29, h * 0.36, 0.01], () => {
        k.lathe("metal", [0, 0, 0], [[0, 0], [0.026, 0.006], [0.028, 0.011], [0.011, 0.012]], { sides: 32 });
        k.cyl("paper", [0, 0.01, 0], 0.0105, h * 0.17);
        bulb(k, [0, 0.01 + h * 0.17 + 0.032, 0], 0.02, { type: "candle", up: true });
        shade(k, "shade", h * 0.16, w * 0.19, w * 0.11, h * 0.44, { hold: h * 0.06, skin: p.skin });
      });
    }
  },
  /** Рассеянный свет из-за диска: накладка закрывает лампу целиком. */
  disc(k, { w, d, h, z }) {
    k.cyl("metal", [0, h / 2, z], w * 0.2, d - 0.018, { turn: [90, 0, 0], sides: 48 });
    k.lathe("glow", [0, h / 2, z + d * 0.55], [[w * 0.19, 0], [w * 0.4, 0.002], [w * 0.4, 0.007], [w * 0.19, 0.008]], { turn: [90, 0, 0], sides: 72 });
    k.lathe("main", [0, h / 2, d / 2 - 0.02], [[0, 0], [w * 0.48, 0], [w * 0.5, 0.004], [w * 0.49, 0.01], [w * 0.3, 0.018], [0, 0.02]], { turn: [90, 0, 0], sides: 88 });
  },
};
/** Бра: стена — со стороны −z. */
export function sconce(k, o, p) {
  const { w, d, h } = o;
  const z = -d / 2;
  const own = WALL[p.kind];
  let at = own?.(k, { ...o, z }, p);
  if (!own) {
    rose(k, h * 0.36, z);
    k.pipe("metal", [[0, h * 0.36, z + 0.03], [0, h * 0.36, 0.01], [0, h * 0.5, 0.01]], 0.0066, 0.035);
    k.at([0, h * 0.42, 0.01], () => {
      const r = Math.min(w, d);
      shade(k, "shade", 0, r * 0.48, r * (p.shape === "drum" ? 0.48 : 0.34), h * 0.56, { hold: h * 0.1, skin: p.skin });
      bulb(k, [0, h * 0.29, 0], 0.022, { up: true, type: p.bulb });
      holder(k, [0, h * 0.075, 0], h * 0.29 - 0.034, 0.013);
    });
  }
  if (p.cord) pull(k, [Math.min(w * 0.18, 0.03), h * 0.36, z + 0.02]);
  at ??= [0, h * 0.6, d * 0.2];
  k.light(at, { power: p.lm ?? 400, kelvin: p.k ?? 2700 });
}

/** Гирлянда ламп по длине предмета. */
export function garland(k, o, p) {
  const n = p.n ?? Math.max(4, Math.round(o.w / 0.18));
  const turns = Math.max(36, n * 3);
  // Волнами гирлянда висит на трёх крючках, обычно — на двух.
  const y = (t) => o.h * (0.2 + 0.8 * (p.waves ? 2 * ((t * 2) % 1) - 1 : 2 * t - 1) ** 2);
  if (p.flags) for (let i = 0; i < n - 1; i++) {
    const t = (i + 1) / n;
    k.at([-o.w / 2 + o.w * t, y(t) + 0.001, 0], () => k.slab(i % 2 ? "accent2" : "accent", [0, 0, -0.0006], [[-0.035, 0], [0, 0.085], [0.035, 0]], 0.0012, { turn: [90, 0, 0] }));
  }
  k.tube("cord", Array.from({ length: turns + 1 }, (_, i) => [-o.w / 2 + (o.w * i) / turns, y(i / turns), 0]), 0.0024, { sides: 7 });
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    k.cyl("dark", [-o.w / 2 + o.w * t, y(t) - 0.032, 0], 0.0105, 0.032);
    bulb(k, [-o.w / 2 + o.w * t, y(t) - 0.056, 0], 0.02, { type: p.bulb });
  }
  k.light([0, 0, 0], { power: p.lm ?? 260, kelvin: p.k ?? 2400 });
}
