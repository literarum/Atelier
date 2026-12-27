/** Содержимое шкафов, полок и ящиков: одежда, посуда, книги, коробки, обувь, игрушки, средства для ванной. */
import { ellipse } from "../geometry.js";
import { bottle } from "./carcass.js";

const CLOTH = ["accent", "main2", "accent2", "towel", "sheet"];
const PLASTIC = ["plate", "leaf", "clearware", "bloom2", "pipeblue", "wax"];
const pick = (list, i) => list[((i % list.length) + list.length) % list.length];
/** Делит ширину на места шагом не меньше step: build получает середину, номер и ширину места. */
const along = ({ x, w }, step, build) => {
  const n = Math.max(1, Math.floor(w / step));
  for (let i = 0; i < n; i++) build(x - w / 2 + (w * (i + 0.5)) / n, i, w / n);
};

const fold = (k, x, y, z, w, d, n, seed) => {
  for (let i = 0; i < n; i++) k.cushion(pick(CLOTH, seed + i), [x + ((i * 7) % 3) * 0.003, y + i * 0.032, z], [w, 0.034, d], { r: 0.012, puff: [0.004, 0.003, 0.006], wrinkle: 0.002, cells: 8 });
};
/** Стопка вложенных тарелок: каждая лежит дном в предыдущей. */
export const plates = (k, [x, y, z], n, r = 0.11, slot = "ceramic") => {
  for (let j = 0; j < n; j++) k.lathe(slot, [x, y + j * 0.004, z], [[0, 0], [r * 0.545, 0], [r, 0.013], [r * 0.99, 0.016], [r * 0.527, 0.004], [0, 0.004]], { sides: 36 });
};
/** Стопка пиал: ножка верхней стоит в чаше нижней. */
const bowls = (k, [x, y, z], n, h) => {
  for (let j = 0; j < n; j++) k.lathe("ceramic", [x, y + j * 0.0162, z], [[0, 0.01], [0.028, 0.01], [0.028, 0], [0.034, 0], [0.036, 0.01], [0.078, h], [0.075, h], [0.033, 0.015], [0, 0.014]], { sides: 32 });
};
/** Пара обуви носком на +z: подошва, верх и тёмная подкладка. high — ботинки. */
export function shoePair(k, [x, y, z], slot, { size = 1, high = false } = {}) {
  for (const s of [-1, 1]) k.at([x + s * 0.052 * size, y, z], () => {
    k.slab("dark", [0, 0, 0], ellipse(0.044 * size, 0.13 * size, 28, 2.4), 0.016 * size, { r: 0.004 });
    k.ball(slot, [0, 0.014 * size, 0.055 * size], [0.041 * size, 0.045 * size, 0.07 * size], { sides: 20, rows: 12 });
    k.lathe(slot, [0, 0.012 * size, -0.058 * size], [[0.041, 0], [0.043, 0.02], [0.037, high ? 0.13 : 0.062], [0.033, high ? 0.13 : 0.062], [0.033, 0.03]].map(([a, b]) => [a * size, b * size]), { sides: 24, sz: 1.5 });
    k.ball("ink", [0, 0.045 * size, -0.058 * size], [0.034 * size, 0.012 * size, 0.05 * size], { sides: 16, rows: 8 });
  });
}
const SHOES = ["leather", "ink", "ceramic", "accent"];

const KINDS = {
  clothes(k, box, seed) {
    along(box, 0.32, (at, i, own) => fold(k, at, box.y, box.z, Math.min(0.28, own - 0.03), box.d * 0.76, Math.min(6, Math.floor((box.h - 0.05) / 0.04)), seed + i * 2));
  },
  dishes(k, box, seed) {
    const { y, z, h, d } = box;
    const tall = Math.min(0.12, h - 0.03);
    along(box, 0.24, (at, i, own) => {
      const kind = (seed + i) % 3;
      if (kind === 0) plates(k, [at, y, z], Math.min(8, Math.floor(h / 0.01)), Math.min(0.11, own / 2 - 0.005, d / 2));
      else if (kind === 1) for (const s of [-1, 1]) for (const q of [-1, 1]) k.lathe("clearware", [at + s * 0.045, y, z + q * d * 0.2], [[0, 0], [0.026, 0], [0.034, tall], [0.031, tall], [0.024, 0.006], [0,
        0.006]], { sides: 24 });
      else bowls(k, [at, y, z], 3, Math.min(0.055, h * 0.4));
    });
  },
  pots(k, box, seed) {
    const { y, z, h, d } = box;
    along(box, 0.3, (at, i) => {
      const r = Math.min(0.12, d * 0.3);
      const tall = Math.min(h - 0.06, (seed + i) % 2 ? 0.09 : 0.15);
      if (tall < 0.03) return;
      k.lathe((seed + i) % 2 ? "iron" : "steel", [at, y, z], [[0, 0], [r, 0], [r * 1.02, 0.004], [r * 1.02, tall], [r * 0.98, tall], [r * 0.96, 0.006], [0, 0.005]], { sides: 44 });
      k.lathe("steel", [at, y + tall, z], [[r * 1.03, 0], [r * 0.7, 0.012], [0.012, 0.018], [0.014, 0.034], [0, 0.036]], { sides: 36 });
      for (const s of [-1, 1]) k.pipe("dark", [[at + s * r, y + tall * 0.75, z - 0.03], [at + s * (r + 0.03), y + tall * 0.75, z - 0.03], [at + s * (r + 0.03), y + tall * 0.75, z + 0.03], [at + s * r,
        y + tall * 0.75, z + 0.03]], 0.005, 0.01);
    });
  },
  books(k, { x, y, z, w, h, d }, seed) {
    const share = 0.6 + ((seed * 7) % 4) * 0.08;
    let at = 0.02;
    for (let i = 0; at < w * share; i++) {
      const t = 0.018 + ((i * 13 + seed) % 5) * 0.006;
      const tall = Math.min(h - 0.02, 0.19 + ((i * 7 + seed) % 4) * 0.022);
      k.box(pick([...CLOTH, "paper", "ink", "leather"], i + seed), [x - w / 2 + at + t / 2, y, z + d * 0.12], [t, tall, Math.min(0.17, d * 0.7)], 0.002);
      at += t + 0.0015;
    }
    // Свободный конец полки занимает ваза либо стопка книг плашмя.
    const free = w - at - 0.03;
    const middle = x - w / 2 + at + 0.015 + free / 2;
    const r = Math.min(0.05, free / 2 - 0.01, d * 0.3);
    if (r < 0.028) return;
    if (seed % 2) k.lathe("ceramic", [middle, y, z], [[0, 0], [r * 0.6, 0], [r, h * 0.2], [r * 0.45, h * 0.46], [r * 0.5, h * 0.52], [r * 0.4, h * 0.52], [r * 0.3, h * 0.4]], { sides: 28 });
    else for (let i = 0; i < 3; i++) k.box(pick(["ink", "paper", "leather"], i + seed), [middle, y + i * 0.022, z], [r * (2 - i * 0.16), 0.022, Math.min(0.17, d * 0.6)], 0.002);
  },
  boxes(k, box, seed) {
    along(box, 0.34, (at, i, own) => {
      const [bw, bh] = [Math.min(0.32, own - 0.02), Math.min(0.2, box.h - 0.04)];
      if (bh < 0.04) return;
      k.box((seed + i) % 2 ? "cane" : "main2", [at, box.y, box.z], [bw, bh, box.d * 0.76], 0.01, { steps: 3 });
      k.box("dark", [at, box.y + bh * 0.6, box.z + box.d * 0.38], [0.07, 0.018, 0.002], 0.001);
    });
  },
  cutlery(k, { x, y, z, w, d }) {
    const n = Math.max(2, Math.floor(w / 0.085));
    for (let i = 0; i <= n; i++) k.box("inner", [x - w / 2 + (w * i) / n, y, z], [0.005, 0.045, d * 0.9], 0.001);
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
      const at = x - w / 2 + (w * (i + 0.5)) / n + (j - 2) * 0.007;
      k.box("steel", [at, y + 0.0005 + j * 0.0018, z + 0.02], [0.007, 0.002, 0.13], 0.001);
      k.ball("steel", [at, y + 0.0025 + j * 0.0018, z - 0.06], [0.011, 0.003, i % 2 ? 0.022 : 0.028], { sides: 14, rows: 8 });
    }
  },
  sundries(k, box, seed) {
    const { y, z, h, d } = box;
    along(box, 0.09, (at, i) => {
      const [r, tall] = [Math.min(d * 0.32, 0.026 + ((i + seed) % 3) * 0.006), Math.min(h - 0.03, 0.1 + ((i * 5 + seed) % 4) * 0.035)];
      if (tall > 0.03) k.lathe(pick(PLASTIC, i + seed), [at, y, z + ((i % 2) - 0.5) * Math.max(0, d - 2 * r) * 0.4], [[0, 0], [r, 0], [r, tall * 0.75], [r * 0.5, tall * 0.84], [r * 0.5, tall], [0, tall]], { sides: 22 });
    });
  },
  /** Ванная: полка с флаконами чередуется с полкой полотенец; на мелкой полке — только флаконы. */
  care(k, box, seed) {
    KINDS[seed % 2 && box.d > 0.18 ? "clothes" : "sundries"](k, box, seed);
  },
  shoes(k, box, seed) {
    const size = Math.min(1, box.d / 0.27);
    if (box.h > 0.08 * size) along(box, 0.23 * size, (at, i) => shoePair(k, [at, box.y, box.z], pick(SHOES, i + seed), { size, high: box.h > 0.2 && (i + seed) % 3 === 0 }));
  },
  toys(k, box, seed) {
    const { y, z, h, d } = box;
    const s = Math.min(1, (h - 0.02) / 0.2, d / 0.26);
    const put = (slot, at, size) => k.box(slot, at, size, 0.004 * s, { steps: 3 });
    along(box, 0.24, (at, i) => {
      const kind = (seed + i) % 4;
      if (kind === 0) for (const [dx, dy, slot] of [[-0.036, 0, "pipered"], [0.036, 0, "pipeblue"], [0, 0.07, "wax"]]) put(slot, [at + dx * s, y + dy * s, z], [0.068 * s, 0.07 * s, 0.068 * s]);
      else if (kind === 1) k.ball("pipered", [at, y + 0.075 * s, z], 0.075 * s, { sides: 32 });
      else if (kind === 2) {
        put("pipeblue", [at, y + 0.016 * s, z], [0.17 * s, 0.04 * s, 0.08 * s]);
        put("plate", [at - 0.01 * s, y + 0.055 * s, z], [0.09 * s, 0.035 * s, 0.07 * s]);
        for (const x of [-1, 1]) for (const q of [-1, 1]) k.cyl("dark", [at + x * 0.05 * s, y + 0.02 * s, z + q * 0.04 * s - 0.006], 0.02 * s, 0.012, { turn: [90, 0, 0], sides: 20 });
      } else for (const [dy, r] of [[0.06, 0.06], [0.145, 0.045]]) {
        k.ball("lid", [at, y + dy * s, z], r * s, { sides: 24 });
        if (dy > 0.1) for (const q of [-1, 1]) k.ball("lid", [at + q * 0.034 * s, y + 0.182 * s, z], 0.016 * s, { sides: 14, rows: 8 });
        else for (const q of [-1, 1]) k.ball("lid", [at + q * 0.045 * s, y + 0.02 * s, z + 0.05 * s], [0.02 * s, 0.02 * s, 0.035 * s], { sides: 14, rows: 8 });
      }
    });
  },
};
/** Наполняет место box = {x, y, z, w, h, d}: y — полка, z — середина глубины. */
export function fill(k, kind, box, seed = 0) {
  if (box.w < 0.08 || box.h < 0.06 || box.d < 0.07) return;
  KINDS[kind]?.(k, box, seed);
}
/** Бутылки лёжа в ячейке cw × ch: горлышко к лицу. */
export const lying = (k, [x, y, z], d, seed) => k.at([x, y, z + d / 2 - Math.min(0.31, d)], () => bottle(k, seed % 3 ? "leaf" : "pipered", [0, 0, 0], Math.min(0.31, d), 0.037), { rx: 90 });
/** Что обычно лежит на полках и в ящиках. shelf, drawer, first — верхний ящик. */
export const HABITS = Object.freeze({
  clothes: { shelf: "clothes", drawer: "clothes", first: "clothes" }, kitchen: { shelf: "dishes", drawer: "pots", first: "cutlery" }, books: { shelf: "books", drawer: "boxes", first: "sundries" },
  bath: { shelf: "care", drawer: "clothes", first: "sundries" }, boxes: { shelf: "boxes", drawer: "boxes", first: "sundries" }, shoes: { shelf: "shoes", drawer: "shoes", first: "shoes" },
  toys: { shelf: "toys", drawer: "toys", first: "toys" }, none: null,
});
