/** Погонаж помещения: плинтусы и карнизы по профилям, с разрывами у дверей. */
import { overOf } from "../../services/ceiling.js";
import { trimOf } from "../../services/finish.js";
import { frame, pointAt } from "../../services/lines.js";
import { casingReach } from "../../services/openings.js";
import { wallThickness } from "../../services/walls.js";
import { Kit } from "./kit.js";

const GRAIN = { steps: 3, grain: "x" };
/** Плинтус: k, середина и длина отрезка, высота, вылет от стены, сторона стены. */
const PLINTHS = {
  flat: (k, m, l, h, d, side) => k.box("plinth", [m, 0, (side * d) / 2], [l, h, d], 0.0018, GRAIN),
  round: (k, m, l, h, d, side) => k.box("plinth", [m, 0, (side * d) / 2], [l, h, d], d * 0.48, { ...GRAIN, steps: 5 }),
  classic(k, m, l, h, d, side) {
    k.box("plinth", [m, 0, (side * d) / 2], [l, h * 0.68, d], 0.003, GRAIN);
    k.box("plinth", [m, h * 0.64, side * d * 0.4], [l, h * 0.12, d * 0.8], d * 0.3, { ...GRAIN, steps: 4 });
    k.box("plinth", [m, h * 0.72, side * d * 0.26], [l, h * 0.28, d * 0.52], d * 0.2, { ...GRAIN, steps: 4 });
  },
  step(k, m, l, h, d, side) {
    k.box("plinth", [m, 0, (side * d) / 2], [l, h * 0.6, d], 0.002, GRAIN);
    k.box("plinth", [m, 0, side * d * 0.27], [l, h, d * 0.54], 0.002, GRAIN);
  },
  cable(k, m, l, h, d, side) {
    k.box("plinth", [m, 0, (side * d) / 2], [l, h, d], 0.004, GRAIN);
    for (const y of [h * 0.22, h * 0.76]) k.box("dark", [m, y, side * d], [l, 0.0015, 0.0012], 0.0003);
  },
  flush(k, m, l, h, d, side) {
    k.box("plinth", [m, 0, side * 0.0007], [l, h - 0.004, 0.0014], 0.0004, GRAIN);
    k.box("dark", [m, h - 0.004, side * 0.0006], [l, 0.004, 0.0014], 0.0003);
  },
  shadow: (k, m, l, h, d, side) => k.box("dark", [m, 0, side * 0.0005], [l, h, 0.0014], 0.0003),
};
/**
 * Лента, спрятанная за кромкой, светит вверх и рисуется одной гранью: снизу она не видна. Тонкая коробка с ребра занимала бы
 * доли пикселя, и её яркие точки пробивались бы сквозь стену.
 */
/**
 * Плоская полоса, обращённая вниз. Без торцов: миллиметровая грань длиной в комнату на экране тоньше пикселя,
 * видеокарта ошибается в её глубине, и по стенам соседних комнат бегут светлые точки.
 */
export const stripDown = (k, slot, at, w, d) => k.panel(slot, at, w, d);
export const glowUp = (k, at, w, d) => k.sheet("glow", at, (u, v) => [(v - 0.5) * w, 0, (0.5 - u) * d], 1, 1, [1, 1]);
const CORNICES = {
  cove: (k, m, l, H, h, d, side) =>
    k.sheet("cornice", [m, H, 0], (u, v) => [(v - 0.5) * l, -h * (1 - Math.sin((u * Math.PI) / 2)), side * d * (1 - Math.cos((u * Math.PI) / 2))], 10, 1, [0.1, l]),
  step(k, m, l, H, h, d, side) {
    for (const [high, out] of [[1, 0.25], [0.65, 0.56], [0.3, 1]]) k.box("cornice", [m, H - h * high, (side * d * out) / 2], [l, h * high, d * out], 0.005, GRAIN);
  },
  shadow: (k, m, l, H, h, d, side) => k.box("dark", [m, H - h, side * 0.0006], [l, h, 0.0014], 0.0003),
  light(k, m, l, H, h, d, side) {
    k.box("cornice", [m, H - h, side * d * 0.5], [l, 0.02, d], 0.003);
    k.box("cornice", [m, H - h, side * (d - 0.006)], [l, h * 0.5, 0.012], 0.003);
    glowUp(k, [m, H - h + 0.026, side * d * 0.7], l, 0.02);
  },
};

/** Примыкание подвесного потолка к стене: вставка, теневая щель или парящий свет. */
const EDGES = {
  insert: (k, m, l, H, side) => k.box("opal", [m, H - 0.0016, side * 0.004], [l, 0.0024, 0.008], 0.0004),
  shadow: (k, m, l, H, side) => k.box("dark", [m, H - 0.0014, side * 0.005], [l, 0.002, 0.01], 0.0003),
  float(k, m, l, H, side) {
    stripDown(k, "glow", [m, H - 0.0016, side * 0.006], l, 0.012);
  },
};

/** @param ceiling высота, под которую встаёт карниз; closed — потолок виден @returns {Map<string, object>} геометрия по материалам */
export function trims({ wall, side, openings, spans }, room, settings, ceiling = settings.wallHeight, closed = false) {
  const k = new Kit();
  const { radians } = frame(wall);
  const [ox, oz] = pointAt(wall, 0, (side * wallThickness(wall, settings)) / 2);
  const { plinth, cornice } = trimOf(room);
  const { edge, base } = overOf(room);
  const build = () => {
    if (closed && base !== "slab") for (const [a, b] of spans) EDGES[edge]?.(k, (a + b) / 2, b - a, ceiling, side);
    if (plinth) {
      const doors = openings.filter((o) => o.sill < 0.05).map((o) => {
        const half = o.width / 2 + casingReach(o, side);
        return [o.at - half, o.at + half];
      });
      const cut = (parts, [a, b]) => parts.flatMap(([l, r]) => [[l, Math.min(r, a)], [Math.max(l, b), r]]).filter(([l, r]) => r - l > 0.004);
      for (const [a, b] of spans.flatMap((span) => doors.reduce(cut, [span]))) {
        const [m, l] = [(a + b) / 2, b - a];
        PLINTHS[plinth.form](k, m, l, plinth.h, plinth.d, side);
        if (plinth.lit) k.box("glow", [m, 0.002, side * (plinth.d + 0.001)], [l, 0.005, 0.002], 0.0004);
      }
    }
    if (cornice) for (const [a, b] of spans) CORNICES[cornice.form](k, (a + b) / 2, b - a, ceiling, cornice.h, cornice.d, side);
  };
  k.at([ox, 0, oz], build, { ry: (-radians * 180) / Math.PI });
  return k.count ? k.finish().still : new Map();
}
