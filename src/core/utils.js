/** Чистые утилиты без зависимости от DOM и доменной модели. */

export const round = (x, digits = 3) => Math.round(x * 10 ** digits) / 10 ** digits;
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const deep = (value) => structuredClone(value);
export const finite = (x) => typeof x === "number" && Number.isFinite(x);
/** Середина ряда: не сбивается из-за одного странного значения. */
export const median = (values) => values.toSorted((a, b) => a - b)[values.length >> 1];
export const sum = (items, pick = (value) => value) => items.reduce((total, item, index) => total + pick(item, index), 0);
/** Map.groupBy есть не во всех браузерах, которые поддерживает приложение. */
export function groupBy(items, pick) {
  const groups = new Map();
  for (const item of items) {
    const key = pick(item);
    if (groups.has(key)) groups.get(key).push(item);
    else groups.set(key, [item]);
  }
  return groups;
}
export const isHexColor = (value) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

/** randomUUID доступен только в secure context, поэтому нужен запасной вариант. */
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `o${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;

const formatters = new Map();
/** Число в русской локали с фиксированным числом знаков; форматтеры кэшируются — их создание дорого. */
export function fmt(value, digits = 2) {
  if (!formatters.has(digits)) {
    formatters.set(digits, new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }));
  }
  return formatters.get(digits).format(Number(value));
}
/** «Пластик (ПВХ)» → «пластик (ПВХ)»: аббревиатуры остаются заглавными. */
export const lowerFirst = (text) => text.slice(0, 1).toLowerCase() + text.slice(1);
export const millimetres = (metres) => Math.round(metres * 1000);

/** Выбор формы слова: plural(5, ["дверь", "двери", "дверей"]) → «дверей». */
export function plural(count, [one, few, many]) {
  const tens = count % 100;
  const units = count % 10;
  if (tens > 10 && tens < 20) return many;
  if (units === 1) return one;
  return units >= 2 && units <= 4 ? few : many;
}

/** #rrggbb → [r, g, b] в диапазоне 0…1; некорректное значение превращается в нейтральный серый. */
export function hexToRgb(hex) {
  const safe = isHexColor(hex) ? hex : "#a0a0a0";
  return [1, 3, 5].map((i) => parseInt(safe.slice(i, i + 2), 16) / 255);
}
/** Осветляет (mult > 1) или затемняет (mult < 1) цвет. */
export const shade = (hex, mult = 1) =>
  "#" + hexToRgb(hex)
    .map((c) => clamp(Math.round(c * 255 * mult), 0, 255).toString(16).padStart(2, "0"))
    .join("");

/** Смешивает два цвета: 0 — первый, 1 — второй. */
export function mixColor(from, to, share) {
  const [a, b] = [hexToRgb(from), hexToRgb(to)];
  return "#" + a.map((c, i) => Math.round((c + (b[i] - c) * share) * 255).toString(16).padStart(2, "0")).join("");
}
/** Воспринимаемая светлота цвета от 0 до 1. */
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function parseNumber(raw) {
  const value = String(raw).trim() === "" ? Number.NaN : Number(String(raw).replace(",", "."));
  if (!finite(value)) throw Error("Введите числовое значение");
  return value;
}
