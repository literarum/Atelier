/** Насколько штора закрывает окно. В проекте хранится ход механизма (open, 0…1), а человек задаёт долю окна. */
import { clamp } from "../core/utils.js";
import { furnish } from "./furnish.js";

/** Стопка собранной ткани тоже занимает место: меньше этой доли окна штора не освободит. */
const FOLDED = { both: 0.4, portiere: 0.4, tulle: 0.4, cafe: 0.4, threads: 0.3, vertical: 0.16, blinds: 0.12 };
const lift = (drop, folded, least = 0.6) => (drop > least ? [drop, drop * folded] : [drop, 1]);

/** Доля окна под тканью в начале и в конце хода механизма. */
const travel = ({ kind = "both", closed, part = 0.2, drop, h = 2.4, w = 2.4 }) => {
  switch (kind) {
    case "both": case "portiere": return closed ? [1, FOLDED[kind]] : [Math.max(part, 0.12 / w) * 2, 1];
    case "roman": return lift(closed ? 1 : drop ?? 0.6, 0.24);
    case "austrian": return [closed ? 1 : drop ?? 0.6, (closed ? 1 : drop ?? 0.6) * 0.3];
    case "roller": return closed ? [1, 0.14] : (drop ?? 0.45) < 0.7 ? [drop ?? 0.45, 1] : [drop, 0.14];
    case "pleated": return lift(closed ? 1 : drop ?? 0.55, 0.14);
    case "panels": return [1, 1 / Math.max(3, Math.round(w / 0.6))];
    default: return [1, FOLDED[kind] ?? 0.4];
  }
};

export function curtainOf(o) {
  const [family, params] = furnish(o).model;
  if (family !== "curtain") return null;
  const [from, to] = travel({ ...params, w: o.w, h: o.h }).map((v) => clamp(v, 0, 1));
  return { least: Math.min(from, to), most: Math.max(from, to), covers: from + (to - from) * Number(o.open ?? 0), from, to };
}
/** Ход механизма для нужной доли окна; начальное положение не хранится. */
export function setCover(o, share) {
  const { from, to } = curtainOf(o);
  const open = from === to ? 0 : Math.round(clamp((share - from) / (to - from), 0, 1) * 1000) / 1000;
  if (open) o.open = open;
  else delete o.open;
}
