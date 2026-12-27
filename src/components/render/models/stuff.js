/** Содержимое шкафов и ящиков: одежда, посуда, книги, коробки. Видно, только пока открыта дверь или ящик. */
const CLOTH = ["accent", "main2", "accent2", "towel", "sheet"];
const pick = (list, i) => list[((i % list.length) + list.length) % list.length];

const fold = (k, x, y, z, w, d, n, seed) => {
  for (let i = 0; i < n; i++) k.cushion(pick(CLOTH, seed + i), [x + ((i * 7) % 3) * 0.003, y + i * 0.032, z], [w, 0.034, d], { r: 0.012, puff: [0.004, 0.003, 0.006], wrinkle: 0.002, cells: 8 });
};
const KINDS = {
  clothes(k, { x, y, z, w, h, d }, seed) {
    const n = Math.max(1, Math.floor(w / 0.32));
    for (let i = 0; i < n; i++) fold(k, x - w / 2 + (w * (i + 0.5)) / n, y, z, Math.min(0.28, w / n - 0.03), d * 0.76, Math.min(6, Math.floor((h - 0.05) / 0.04)), seed + i * 2);
  },
  dishes(k, { x, y, z, w, h, d }, seed) {
    const n = Math.max(1, Math.floor(w / 0.24));
    for (let i = 0; i < n; i++) {
      const at = x - w / 2 + (w * (i + 0.5)) / n;
      const kind = (seed + i) % 3;
      if (kind === 0) for (let j = 0; j < Math.min(8, Math.floor(h / 0.02)); j++) k.lathe("ceramic", [at, y + j * 0.012, z], [[0, 0], [0.06, 0], [0.11, 0.013], [0.109, 0.016], [0.058, 0.004], [0, 0.003]], { sides: 36 });
      else if (kind === 1) for (const s of [-1, 1]) for (const q of [-1, 1]) k.lathe("clearware", [at + s * 0.045, y, z + q * d * 0.2], [[0, 0], [0.026, 0], [0.034, Math.min(0.12, h - 0.03)], [0.031,
        Math.min(0.12, h - 0.03)], [0.024, 0.006], [0, 0.006]], { sides: 24 });
      else for (let j = 0; j < 3; j++) k.lathe("ceramic", [at, y + j * 0.026, z], [[0, 0], [0.035, 0], [0.078, Math.min(0.055, h * 0.4)], [0.075, Math.min(0.055, h * 0.4)], [0.032, 0.005], [0, 0.004]], { sides: 32 });
    }
  },
  pots(k, { x, y, z, w, h, d }, seed) {
    const n = Math.max(1, Math.floor(w / 0.3));
    for (let i = 0; i < n; i++) {
      const at = x - w / 2 + (w * (i + 0.5)) / n;
      const r = Math.min(0.12, d * 0.3);
      const tall = Math.min(h - 0.06, (seed + i) % 2 ? 0.09 : 0.15);
      if (tall < 0.03) continue;
      k.lathe((seed + i) % 2 ? "iron" : "steel", [at, y, z], [[0, 0], [r, 0], [r * 1.02, 0.004], [r * 1.02, tall], [r * 0.98, tall], [r * 0.96, 0.006], [0, 0.005]], { sides: 44 });
      k.lathe("steel", [at, y + tall, z], [[r * 1.03, 0], [r * 0.7, 0.012], [0.012, 0.018], [0.014, 0.034], [0, 0.036]], { sides: 36 });
      for (const s of [-1, 1]) k.pipe("dark", [[at + s * r, y + tall * 0.75, z - 0.03], [at + s * (r + 0.03), y + tall * 0.75, z - 0.03], [at + s * (r + 0.03), y + tall * 0.75, z + 0.03], [at + s * r,
        y + tall * 0.75, z + 0.03]], 0.005, 0.01);
    }
  },
  books(k, { x, y, z, w, h, d }, seed) {
    for (let at = 0.02, i = 0; at < w * 0.82; i++) {
      const t = 0.018 + ((i * 13 + seed) % 5) * 0.006;
      const tall = Math.min(h - 0.02, 0.19 + ((i * 7 + seed) % 4) * 0.022);
      k.box(pick([...CLOTH, "paper", "ink", "leather"], i + seed), [x - w / 2 + at + t / 2, y, z + d * 0.12], [t, tall, Math.min(0.17, d * 0.7)], 0.002);
      at += t + 0.0015;
    }
  },
  boxes(k, { x, y, z, w, h, d }, seed) {
    const n = Math.max(1, Math.floor(w / 0.34));
    for (let i = 0; i < n; i++) {
      const [bw, bh] = [Math.min(0.32, w / n - 0.02), Math.min(0.2, h - 0.04)];
      if (bh < 0.04) continue;
      const at = x - w / 2 + (w * (i + 0.5)) / n;
      k.box((seed + i) % 2 ? "cane" : "main2", [at, y, z], [bw, bh, d * 0.76], 0.01, { steps: 3 });
      k.box("dark", [at, y + bh * 0.6, z + d * 0.38], [0.07, 0.018, 0.002], 0.001);
    }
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
  sundries(k, { x, y, z, w, h, d }, seed) {
    const n = Math.max(1, Math.floor(w / 0.09));
    for (let i = 0; i < n; i++) {
      const [r, tall] = [0.026 + ((i + seed) % 3) * 0.006, Math.min(h - 0.03, 0.1 + ((i * 5 + seed) % 4) * 0.035)];
      if (tall > 0.03) k.lathe(pick(["plate", "accent2", "clearware", "bloom2", "pipeblue"], i + seed), [x - w / 2 + (w * (i + 0.5)) / n, y, z + ((i % 2) - 0.5) * d * 0.3], [[0, 0], [r, 0], [r, tall * 0.75],
        [r * 0.5, tall * 0.84], [r * 0.5, tall], [0, tall]], { sides: 22 });
    }
  },
};
/** Наполняет место box = {x, y, z, w, h, d}: y — полка, z — середина глубины. */
export function fill(k, kind, box, seed = 0) {
  if (box.w < 0.08 || box.h < 0.06 || box.d < 0.12) return;
  KINDS[kind]?.(k, box, seed);
}
/** Что обычно лежит на полках и в ящиках. shelf, drawer, first — верхний ящик. */
export const HABITS = Object.freeze({
  clothes: { shelf: "clothes", drawer: "clothes", first: "clothes" }, kitchen: { shelf: "dishes", drawer: "pots", first: "cutlery" }, books: { shelf: "books", drawer: "boxes", first: "sundries" },
  bath: { shelf: "sundries", drawer: "clothes", first: "sundries" }, boxes: { shelf: "boxes", drawer: "boxes", first: "sundries" }, none: null,
});
