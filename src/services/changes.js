/** Что изменилось между двумя версиями проекта — одной фразой для журнала совместной работы. */
import { itemName } from "../data/catalog.js";
import { POINT_MAP } from "../data/utilities.js";
import { openingName } from "./openings.js";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const NAMES = {
  rooms: (r) => `помещение «${r.name}»`, objects: (o) => `предмет «${itemName(o)}»`, openings: (o) => `проём «${openingName(o)}»`, annotations: () => "размерная линия", walls: () => "стена",
  points: (p) => `точка сетей «${POINT_MAP.get(p.kind)?.name ?? ""}»`, comments: () => "замечание",
};
const REST = [["settings", "настройки"], ["meta", "название или масштаб"], ["budget", "смета"], ["underlay", "подложка"], ["wiring", "проводка"], ["stages", "ход работ"]];

/** Чем отличается элемент: где стоит, какого размера или как выглядит. */
function verb(before, after) {
  const differs = (...keys) => keys.some((key) => !same(before[key], after[key]));
  const words = [differs("x", "y", "z", "rotation", "at", "coord") && "место", differs("w", "d", "h", "width", "height", "sill", "points", "modules") && "размер",
    differs("color", "mats", "floor", "finish", "ceiling", "finishA", "finishB", "glass") && "отделка", differs("text", "replies", "done") && "обсуждение"].filter(Boolean);
  return words.length ? ` (${words.join(", ")})` : "";
}

/** @returns {string[]} до limit строк и, если правок больше, их число */
export function describeChanges(before, after, limit = 3) {
  const lines = [];
  for (const [key, name] of Object.entries(NAMES)) {
    const [old, now] = [before[key] ?? [], after[key] ?? []].map((list) => new Map(list.map((item) => [item.id, item])));
    for (const [id, item] of now) {
      if (!old.has(id)) lines.push(`Добавлено: ${name(item)}`);
      else if (!same(old.get(id), item)) lines.push(`Изменено: ${name(item)}${verb(old.get(id), item)}`);
    }
    for (const [id, item] of old) if (!now.has(id)) lines.push(`Удалено: ${name(item)}`);
  }
  for (const [key, name] of REST) if (!same(before[key], after[key])) lines.push(`Изменено: ${name}`);
  return lines.length > limit ? [...lines.slice(0, limit), `И ещё правок: ${lines.length - limit}`] : lines;
}
