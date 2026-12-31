/** Общие детали светильников: лампы с цоколем, патроны, абажуры, шнуры с выключателем. */
import { ellipse } from "../geometry.js";

const TAU = Math.PI * 2;
export const ring = (r, y, n = 72, rz = r) => ellipse(r, rz, n).map(([x, z]) => [x, y, z]);

/** Колба: точки [радиус, высота] в долях радиуса лампы от середины; цоколь снизу. */
const GLASS = {
  a60: [[0.46, -1.5], [0.5, -1.25], [0.82, -0.68], [1, -0.05], [0.93, 0.4], [0.66, 0.77], [0.3, 0.96], [0, 1]],
  globe: [[0.42, -1.28], [0.62, -1.02], [1.05, -0.62], [1.3, 0], [1.18, 0.55], [0.8, 1.02], [0.36, 1.25], [0, 1.3]],
  candle: [[0.4, -1.4], [0.58, -0.9], [0.62, -0.4], [0.5, 0.3], [0.22, 1], [0.06, 1.4], [0, 1.42]],
  edison: [[0.42, -1.5], [0.52, -1.2], [0.86, -0.5], [0.94, 0.1], [0.72, 0.8], [0.36, 1.3], [0.1, 1.48], [0, 1.5]],
  tube: [[0.42, -1.5], [0.5, -1.35], [0.5, 1.5], [0.3, 1.72], [0, 1.76]],
  reflector: [[0.46, -1.5], [0.5, -1.2], [1.1, 0.35], [1.12, 0.5], [0, 0.56]],
};
/** Лампа с резьбовым цоколем. at — середина колбы, r — её радиус; up — цоколь снизу. */
export function bulb(k, [x, y, z], r = 0.028, { type = "a60", up = false } = {}) {
  const glass = GLASS[type] ?? GLASS.a60;
  const base = glass[0][1] * r;
  k.at([x, y, z], () => {
    const clear = type === "edison" || type === "tube";
    k.lathe(clear ? "clearware" : "glow", [0, 0, 0], glass.map(([a, b]) => [a * r, b * r]), { sides: 28, smooth: 3 });
    // Нить держит стеклянная ножка, выходящая из цоколя.
    if (clear) k.lathe("plate", [0, 0, 0], [[r * 0.43, base], [r * 0.17, base + r * 0.12], [r * 0.13, base * 0.72], [0, base * 0.7]], { sides: 14 });
    if (clear) for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      k.tube("glow", [[Math.cos(a) * r * 0.12, base * 0.8, Math.sin(a) * r * 0.12], [Math.cos(a) * r * 0.32, r * 0.2, Math.sin(a) * r * 0.32], [0, r * 0.95, 0]], 0.0009, { sides: 5 });
    }
    const thread = [[0, base - r * 0.98], [r * 0.16, base - r * 0.98], [r * 0.3, base - r * 0.82]];
    for (let i = 0; i < 4; i++) thread.push([r * 0.43, base - r * (0.72 - i * 0.18)], [r * 0.39, base - r * (0.63 - i * 0.18)]);
    k.lathe("steel", [0, 0, 0], [...thread, [r * 0.45, base + r * 0.02]], { sides: 22 });
  }, { rx: up ? 0 : 180 });
}
/** Патрон: от цоколя лампы вверх до крепления, чтобы лампа не висела в воздухе. */
export const holder = (k, [x, y, z], top, r = 0.014) => k.cyl("metal", [x, y, z], r, top - y, { sides: 24 });
/** Патрон под стоящей лампой: стакан с накаткой и ключом выключателя. y — середина колбы. */
export function socket(k, [x, y, z], r, from) {
  const top = y - r * 1.62;
  k.lathe("metal", [x, 0, z], [[0.008, from], [0.017, from + 0.006], [0.0185, top - 0.012], [0.0205, top - 0.01], [0.0205, top], [0.014, top], [0.013, top - 0.02]], { sides: 32 });
  k.tube("metal", [[x + 0.017, (from + top) / 2, z], [x + 0.034, (from + top) / 2, z]], 0.0017, { sides: 8 });
  k.cyl("metal", [x + 0.034, (from + top) / 2, z], 0.0048, 0.006, { turn: [0, 0, -90], sides: 16 });
}

const SKINS = {
  /** Плиссе: мелкие складки сходятся к верхнему кольцу. */
  pleated: (a, n) => 1 + 0.022 * Math.abs(((a / TAU) * n * 2) % 2 - 1),
  ribbed: (a, n) => 1 + 0.014 * Math.cos(a * Math.round(n * 0.45)),
  square: (a) => 0.9 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.93,
  scallop: () => 1,
};
/** Абажур: оболочка с толщиной, открытая снизу. hold — высота трёх спиц, которыми он держится за стойку; skin — фактура ткани. */
export function shade(k, slot, y, low, high, h, { sides = 64, hold, skin, trim = "metal" } = {}) {
  if (hold !== undefined) {
    const reach = low + ((high - low) * hold) / h - 0.0015;
    for (let i = 0; i < 3; i++) k.at([0, y + hold, 0], () => k.tube("metal", [[0, 0, 0], [reach * (skin === "square" ? 0.92 : 1), 0, 0]], 0.0018, { sides: 6 }), { ry: i * 120 + 30 });
    k.cyl("metal", [0, y + hold - 0.002, 0], 0.012, 0.004, { sides: 24 });
  }
  const own = SKINS[skin];
  if (!own) {
    k.lathe(slot, [0, y, 0], [[low, 0], [high, h], [high - 0.003, h], [low - 0.003, 0], [low, 0]], { sides });
    for (const [r, at] of [[low, 0], [high, h]]) k.tube(slot, ring(r - 0.0015, y + at), 0.0028, { closed: true, sides: 8 });
    return;
  }
  const n = Math.round((low * TAU) / 0.013);
  const cols = skin === "pleated" ? n * 2 : skin === "square" ? 72 : 144;
  const edge = (u, a, inset = 0) => {
    const r = (low + (high - low) * u) * own(a, n) - inset;
    const dip = skin === "scallop" ? 0.022 * Math.abs(Math.sin(a * 6)) * (1 - u) : 0;
    return [Math.cos(a) * r, y + h * u - dip, Math.sin(a) * r];
  };
  // Две стенки: наружная и внутренняя, ткань видна и сквозь горловину.
  k.sheet(slot, [0, 0, 0], (u, v) => edge(u, -v * TAU), 6, cols, [h, low * TAU]);
  k.sheet(slot, [0, 0, 0], (u, v) => edge(u, v * TAU, 0.0022), 6, cols, [h, low * TAU]);
  for (const u of [0, 1]) k.tube(skin === "scallop" && !u ? trim : slot, Array.from({ length: 96 }, (_, i) => edge(u, (i / 96) * TAU)), 0.0026, { closed: true, sides: 8 });
}
/** Навершие, которым прижат абажур. */
export const finial = (k, y) => k.lathe("metal", [0, y, 0], [[0, 0], [0.009, 0.001], [0.004, 0.006], [0.0075, 0.013], [0.006, 0.021], [0, 0.024]], { sides: 24, smooth: 2 });

/** Шнур по поверхности: от подставки назад, с выключателем. floor — ножной. */
export function cordset(k, z, reach, { floor = false } = {}) {
  const end = z - reach;
  const path = [[0, 0.006, z + 0.01], [0.012, 0.0035, z - reach * 0.2], [0.05, 0.0035, z - reach * 0.55], [0.03, 0.0035, end]];
  k.curve("cord", path, 0.0031, { steps: 8, sides: 8 });
  k.at([path[2][0], 0, path[2][2]], () => {
    if (floor) {
      k.lathe("dark", [0, 0, 0], [[0, 0], [0.034, 0], [0.034, 0.008], [0.026, 0.02], [0, 0.021]], { sides: 36 });
      return k.cyl("steel", [0, 0.02, 0], 0.009, 0.007, { sides: 24 });
    }
    k.box("dark", [0, 0, 0], [0.019, 0.013, 0.05], 0.005, { steps: 4 });
    return k.box("plate", [0, 0.0125, 0.006], [0.009, 0.0025, 0.016], 0.001);
  }, { ry: -28 });
}
