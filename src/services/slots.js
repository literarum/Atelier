/** Из каких частей состоит предмет, проём или точка сетей и чем каждая отделана. */
import { MODEL_SLOTS, POINT_SLOTS, TYPE_SLOTS } from "../data/model-slots.js";
import { OPENING_SLOTS } from "../data/opening-options.js";
import { FALLBACK, SLOT_NAMES, SLOTS } from "../data/options.js";
import { DEFAULT_FINISH, LEGACY_NAMES } from "../data/materials.js";
import { SURFACE_MAP } from "../data/surfaces.js";
import { PLAIN_CEILING, finishOf } from "./finish.js";
import { pointModel } from "./furnish.js";
import { hasLeaf, styleOf } from "./openings.js";

const row = (slot, [label, purpose], choice, usual) => {
  const id = choice?.id ?? choice ?? usual;
  const surface = SURFACE_MAP.get(id);
  const color = choice?.color && choice.color !== surface.color ? choice.color : "";
  return { slot, label, purpose, id, color, name: color ? `${surface.name}, свой цвет` : surface.name };
};
/** Части собранной мебели, которые есть, только если их добавили. */
const PRESENT = {
  top: (build) => build.top > 0, legs: (build) => build.base === "legs", cane: (build) => build.style === "cane",
  glass: (build) => build.columns.some((c) => c.cells.some((q) => q.glass)),
};
const words = (text) => (text ? text.split(" ") : []);

/** @param spec {{model: [string, object], mats: object, size: object}} результат furnish(o) */
export function objectSlots(o, { model: [name], mats, size }) {
  const changed = o.params || o.build || o.worktop || o.type === "custom";
  const own = TYPE_SLOTS[o.type] !== undefined && !changed;
  const { build } = size;
  const names = SLOT_NAMES[name] ?? {};
  return words(own ? TYPE_SLOTS[o.type] : MODEL_SLOTS[name])
    .filter((slot) => !build || (PRESENT[slot]?.(build) ?? true))
    .map((slot) => row(slot, names[slot] ?? SLOTS[slot], mats[slot], FALLBACK[slot]));
}

const finishRow = (target, label, purpose, type, color) => {
  const [id, options] = finishOf(type, color, null);
  const own = options.color ?? "";
  return { target, label, purpose, id, color: own, name: LEGACY_NAMES[type] ?? `${SURFACE_MAP.get(id).name}${own ? ", свой цвет" : ""}` };
};
/** Поверхности помещения: пол, стены, потолок и погонаж. */
export function roomSlots(room) {
  const finish = room.finish ?? DEFAULT_FINISH;
  const ceiling = room.ceiling ?? {};
  const strip = (key, label) => finishRow(`${key}Material`, label, "front", room[`${key}Material`]?.id ?? room[`${key}Material`] ?? "enamelmatt.white", room[`${key}Material`]?.color);
  return [
    finishRow("floor", "Пол", "floor", room.floor ?? "plain", room.color), finishRow("finish", "Стены", "wall", finish.type, finish.color),
    finishRow("ceiling", "Потолок", "ceiling", ceiling.type ?? PLAIN_CEILING, ceiling.color),
    ...((room.plinth ?? "mid") !== "none" ? [strip("plinth", "Плинтус")] : []), ...(["cove", "step", "light"].includes(room.cornice) ? [strip("cornice", "Карниз")] : []),
  ];
}
/** Отделка одной стороны стены. */
export function wallSlot(wall, key, room) {
  const { type, color } = wall[key] ?? room.finish ?? DEFAULT_FINISH;
  return finishRow(key, room.name, "wall", type, color);
}

export function openingSlots(o) {
  const design = o.design ?? (styleOf(o) === "entry" ? "entry" : "flat");
  return OPENING_SLOTS[o.kind]
    .filter(([slot]) => (slot === "frame" ? styleOf(o) !== "empty" : o.kind === "window" || (hasLeaf(o) && (slot !== "glass" || ["glass", "loft"].includes(design)))))
    // Наличник повторяет полотно, пока для него не выбран свой материал.
    .map(([slot, label, purpose, usual]) => row(slot, [label, purpose], o.mats?.[slot] ?? (slot === "frame" ? o.mats?.main : undefined), usual));
}

export function pointSlots(p) {
  const [name] = pointModel(p.kind) ?? [];
  return words(POINT_SLOTS[p.kind]).map((slot) => row(slot, SLOT_NAMES[name]?.[slot] ?? SLOTS[slot], p.mats?.[slot], slot === "main" ? "plastic.white" : FALLBACK[slot]));
}
