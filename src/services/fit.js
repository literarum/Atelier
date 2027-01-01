/** Тонкая настройка изделий: проверка, чтение с обычными значениями и запись отличий. */
import { finite } from "../core/utils.js";
import { makeOf } from "../data/window-makes.js";
import { DOOR_FIT, SHELL_FIT, TRIM_FIT, WINDOW_FIT } from "../data/fit-options.js";

const flat = (groups) => new Map(groups.flatMap(([, list]) => list).map((option) => [option[0], option]));
const SPECS = { door: flat(DOOR_FIT), window: flat(WINDOW_FIT), trim: flat(TRIM_FIT), shell: flat(SHELL_FIT) };

/** Обычное значение настройки. */
export const usualValue = ([, , spec]) => (spec === undefined ? false : Array.isArray(spec) ? spec[0][0] : spec.usual);
/** Обычное значение для рамы из выбранного материала. */
export const windowUsual = (fit, option) => makeOf(fit).fit[option[0]] ?? usualValue(option);
const ownOf = (kind, values, own) => own ?? (kind === "window" ? makeOf(values).fit : undefined);
const fits = ([, , spec], value) =>
  spec === undefined ? typeof value === "boolean" : Array.isArray(spec) ? spec.some(([key]) => key === value) : finite(value) && value >= spec.min - 1e-9 && value <= spec.max + 1e-9;

/** Все значения: заданные пользователем поверх обычных. */
export const fitOf = (kind, values, own) => {
  const usual = ownOf(kind, values, own);
  return Object.fromEntries([...SPECS[kind]].map(([key, option]) => [key, values?.[key] ?? usual?.[key] ?? usualValue(option)]));
};
export const fitValid = (kind, values) =>
  values === undefined || Boolean(values && typeof values === "object" && !Array.isArray(values) && Object.entries(values).every(([key, value]) => SPECS[kind].has(key) && fits(SPECS[kind].get(key), value)));

/** Записывает настройку в item[field]; обычное значение не хранится. own — обычные значения именно этого вида. */
export function setFit(kind, item, field, key, raw, own) {
  const option = SPECS[kind].get(key);
  if (!option) return;
  const spec = option[2];
  const value = spec && !Array.isArray(spec) ? (raw === "" ? undefined : Number(String(raw).replace(",", "."))) : raw;
  const next = { ...item[field] };
  if (value === undefined || value === (ownOf(kind, next, own)?.[key] ?? usualValue(option))) delete next[key];
  else if (fits(option, value)) next[key] = value;
  else throw Error(Array.isArray(spec) || !spec ? `${option[1]}: такого варианта нет` : `${option[1]}: от ${spec.min} до ${spec.max}${spec.unit && ` ${spec.unit}`}`);
  if (Object.keys(next).length) item[field] = next;
  else delete item[field];
}
