/** Состав корпусной мебели по назначению и размерам: так один вид шкафа подходит под любую ширину. */
import { CABINET_LIMITS } from "../data/cabinet-options.js";

const cell = (fill, front = "none", n = 1, h = null, extra = {}) => ({ h, fill, n, front, ...extra });
const column = (cells, w = null) => ({ w, cells });
const repeat = (n, build) => Array.from({ length: n }, (_, i) => build(i));
const count = (side, step, max = 8) => Math.min(max, Math.max(1, Math.round(side / step)));
const base = { t: 0.016, edge: 1, base: "plinth", baseH: 0.08, top: 0, over: 0, style: "flat", handle: "slim", back: true, sliding: 0, gap: 0.003 };
const hinge = (i) => (i % 2 ? "right" : "left");
/** Крайние дверцы открываются от середины: открытая створка не встаёт на пути ящиков. */
const outward = (i, n) => (i < n / 2 ? "left" : "right");

const KINDS = {
  wardrobe: ({ w, h }) => {
    const n = count(w, 0.85);
    const upper = h > 2 ? [cell("empty", w / n > 0.6 ? "pair" : "left", 1, 0.36)] : [];
    return { columns: repeat(n, (i) => column(i % 2 ? [...upper, cell("shelves", w / n > 0.6 ? "pair" : "right", 5)] : [...upper, cell("rod", w / n > 0.6 ? "pair" : "left")])) };
  },
  coupe: ({ w, h }) => {
    const n = Math.max(2, count(w, 0.85));
    return { sliding: Math.min(4, n), columns: repeat(n, (i) => column([cell("empty", "none", 1, h > 2 ? 0.35 : 0.2), ...(i % 2 ? [cell("shelves", "none", 5)] : [cell("rod"), cell("drawers", "none", 2, 0.36)])])) };
  },
  openwardrobe: ({ w }) => ({
    handle: "push",
    columns: repeat(count(w, 0.8), (i) =>
      column(
        i % 3 === 0 ? [cell("shelves", "none", 1, 0.35), cell("rod")] : i % 3 === 1 ? [cell("shelves", "none", 4), cell("drawers", "none", 3, 0.6)] : [cell("shelves", "none", 1, 0.35), cell("rod"), cell("rod")],
      ),
    ),
  }),
  bookcase: ({ w, h }) => ({ t: 0.018, handle: "push", columns: repeat(count(w, 0.65), () => column([cell("shelves", "none", Math.max(1, Math.round(h / 0.36) - 1))])) }),
  bookdoors: ({ w, h }) => ({ t: 0.018, columns: repeat(count(w, 0.6), () => column([cell("shelves", "none", Math.max(1, Math.round((h - 0.7) / 0.36) - 1)), cell("shelves", "pair", 1, 0.66)])) }),
  vitrine: ({ w, h }) => ({
    columns: repeat(count(w, 0.5), (i) => column([cell("shelves", hinge(i), Math.max(2, Math.round(h / 0.4) - 1), null, { glass: true }), ...(h > 1.4 ? [cell("drawers", "none", 1, 0.22)] : [])])),
  }),
  dresser: ({ w, h }) => ({
    base: "legs",
    baseH: Math.min(0.15, h * 0.2),
    top: 0.018,
    over: 0.004,
    columns: repeat(count(w, 0.75), () => column([cell("drawers", "none", Math.max(1, Math.round((h - 0.15) / 0.22)))])),
  }),
  chest: ({ w, h }) => ({ top: 0.018, over: 0.004, baseH: 0.06, columns: repeat(count(w, 0.8), () => column([cell("drawers", "none", Math.max(1, Math.round((h - 0.08) / 0.22)))])) }),
  buffet: ({ w }) => ({
    base: "legs",
    baseH: 0.16,
    top: 0.018,
    over: 0.004,
    columns: repeat(Math.max(2, count(w, 0.5)), (i, n = Math.max(2, count(w, 0.5))) => column(i === Math.floor(n / 2) && n > 2 ? [cell("drawers", "none", 3)] : [cell("shelves", outward(i, n), 1)])),
  }),
  nightstand: ({ h }) => ({ base: "legs", baseH: Math.min(0.14, h * 0.28), top: 0.016, over: 0.003, columns: [column([cell("drawers", "none", h > 0.45 ? 2 : 1)])] }),
  nightopen: ({ h }) => ({ baseH: 0.04, columns: [column([cell("empty"), cell("drawers", "none", 1, h * 0.42)])] }),
  tvstand: ({ w, h }) => ({
    base: "metal",
    baseH: Math.min(0.12, h * 0.25),
    handle: "push",
    columns: repeat(Math.max(2, count(w, 0.6)), (i) => column([i % 2 ? cell("shelves", "none", 1) : cell("shelves", "down", 1)])),
  }),
  tvhang: ({ w }) => ({ base: "none", baseH: 0, handle: "push", columns: repeat(Math.max(2, count(w, 0.7)), () => column([cell("drawers", "none", 1)])) }),
  shoerack: ({ w, h }) => ({ columns: repeat(count(w, 0.7), () => column([cell("shoes", "down", 1), ...(h > 0.8 ? [cell("shoes", "down", 1)] : []), ...(h > 1.2 ? [cell("shoes", "down", 1)] : [])])) }),
  hallway: ({ w }) => ({ columns: repeat(Math.max(2, count(w, 0.7)), (i) => column(i % 2 ? [cell("shelves", "none", 0, 0.32), cell("rod"), cell("shoes", "none", 2, 0.45)] : [cell("shelves", "pair", 4)])) }),
  base: ({ w }) => ({ rails: true, baseH: 0.1, top: 0.038, over: 0.02, columns: repeat(count(w, 0.6), (i) => column([i % 2 ? cell("drawers", "none", 3) : cell("shelves", w / count(w,
    0.6) > 0.5 ? "pair" : outward(i, count(w, 0.6)),
    1)])) }),
  drawers: ({ w }) => ({ rails: true, baseH: 0.1, top: 0.038, over: 0.02, columns: repeat(count(w, 0.8), () => column([cell("drawers", "none", 3)])) }),
  wall: ({ w }) => ({ base: "none", baseH: 0, columns: repeat(count(w, 0.5), (i) => column([cell("shelves", hinge(i), 2)])) }),
  wallglass: ({ w }) => ({ base: "none", baseH: 0, columns: repeat(count(w, 0.5), (i) => column([cell("shelves", hinge(i), 2, null, { glass: true })])) }),
  wallup: ({ w }) => ({ base: "none", baseH: 0, handle: "push", columns: repeat(count(w, 0.8), () => column([cell("shelves", "up", 1)])) }),
  wallopen: ({ w, h }) => ({ base: "none", baseH: 0, columns: repeat(count(w, 0.6), () => column([cell("shelves", "none", Math.max(1, Math.round(h / 0.32) - 1))])) }),
  tall: ({ w }) => ({ baseH: 0.1, columns: repeat(count(w, 0.6), (i) => column([cell("shelves", hinge(i), 2), cell("shelves", hinge(i), 2, 0.9)])) }),
  oventower: () => ({ baseH: 0.1, columns: [column([cell("shelves", "left", 1), cell("microwave", "none", 1, 0.4), cell("oven", "none", 1, 0.6), cell("drawers", "none", 2, 0.5)])] }),
  wine: ({ w }) => ({ baseH: 0.08, columns: repeat(count(w, 0.6), () => column([cell("wine")])) }),
  island: ({ w }) => ({ rails: true, baseH: 0.1, top: 0.04, over: 0.03, columns: repeat(Math.max(2, count(w, 0.6)), (i) => column([i % 2 ? cell("shelves", "pair", 1) : cell("drawers", "none", 3)])) }),
  vanity: ({ w, h }) => ({ base: "none", baseH: 0, top: 0.02, over: 0.005, columns: repeat(count(w, 0.8), () => column([cell("drawers", "none", h > 0.4 ? 2 : 1)])) }),
  desk: ({ w }) => ({ baseH: 0.05, top: 0.025, over: 0.01, back: false, columns: [column([cell("drawers", "none", 3)], Math.min(0.45, w * 0.32)), column([cell("empty", "none", 1, null, { open: true })])] }),
  desk2: ({ w }) => ({
    baseH: 0.05,
    top: 0.025,
    over: 0.01,
    back: false,
    columns: [column([cell("drawers", "none", 3)], Math.min(0.42, w * 0.26)), column([cell("empty", "none", 1, null, { open: true })]), column([cell("shelves", "right", 1)], Math.min(0.42, w * 0.26))],
  }),
  bench: ({ w }) => ({ baseH: 0.03, top: 0.03, over: 0.004, columns: repeat(Math.max(2, count(w, 0.45)), () => column([cell("shoes", "none", 1)])) }),
  mirrorbox: ({ w }) => ({ base: "none", baseH: 0, handle: "push", columns: repeat(count(w, 0.4), (i) => column([cell("shelves", hinge(i), 2)])) }),
  laundry: ({ h }) => ({ baseH: 0.06, columns: [column([...(h > 1.6 ? [cell("shelves", "pair", 2)] : []), cell("basket", "none", 2)])] }),
};
export const AUTO_KINDS = Object.freeze(Object.keys(KINDS));

/** @param options {{auto, style, handle, base, baseH, t}} */
export function autoCabinet({ auto = "wardrobe", ...options }, size) {
  const known = Object.fromEntries(Object.entries(options).filter(([key]) => key in base));
  const build = { ...base, ...(KINDS[auto] ?? KINDS.wardrobe)(size), ...known };
  // Очень высокий комод не получает ящиков больше, чем принимает мастерская.
  const columns = build.columns.map((c) => ({ ...c, cells: c.cells.map((q) => ({ ...q, n: Math.min(CABINET_LIMITS.items, q.n) })) }));
  return { ...build, columns };
}
