/** База материалов: коллекции × тона. Код материала — «коллекция.тон». */
import { SOFT } from "./surfaces/soft.js";
import { STONE } from "./surfaces/stone.js";
import { WOOD } from "./surfaces/wood.js";

export const COLLECTIONS = Object.freeze([...WOOD, ...STONE, ...SOFT]);
export const COLLECTION_MAP = new Map(COLLECTIONS.map((c) => [c.id, c]));

/** Запас на подрезку, %, по способу укладки: ориентиры продавцов плитки и паркета, а не норма. */
const WASTE = { grid: 10, brick2: 10, brick3: 10, plank: 7, random: 10, strip: 7, herring: 15, chevron: 15, basket: 10, hex: 15, penny: 10, scale: 15, pebble: 10 };

export const SURFACES = Object.freeze(
  COLLECTIONS.flatMap((c) =>
    c.tones.map(([tone, name, color, second, extra]) =>
      Object.freeze({
        ...c,
        ...extra,
        tones: undefined,
        collection: c.id,
        tone,
        id: `${c.id}.${tone}`,
        name: `${c.name} · ${name}`,
        short: name,
        color,
        second: second ?? color,
        waste: c.waste ?? WASTE[c.lay] ?? 5,
      }),
    ),
  ),
);
export const SURFACE_MAP = new Map(SURFACES.map((s) => [s.id, s]));
export const surfacesFor = (use) => COLLECTIONS.filter((c) => c.use.includes(use));

/** Способы укладки, доступные для прямоугольной плитки и планок. */
export const LAYS = Object.freeze([
  ["grid", "Прямая, шов в шов"],
  ["brick2", "Вразбежку на 1/2"],
  ["brick3", "Вразбежку на 1/3"],
  ["random", "Хаотичная вразбежку"],
  ["herring", "Ёлочка"],
  ["chevron", "Французская ёлка"],
  ["basket", "Плетёнка"],
  ["strip", "Сплошные полосы"],
]);
/** Формы, которые заданы самой плиткой и на прямоугольную раскладку не меняются. */
export const SHAPED_LAYS = Object.freeze(["hex", "penny", "scale", "pebble"]);
