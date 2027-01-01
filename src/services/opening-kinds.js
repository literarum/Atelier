/** Перечень видов дверей, окон и балконных блоков: один и тот же в инструментах плана, свойствах стены и свойствах проёма. */
import { OPENING_STYLES } from "../core/constants.js";
import { styleOf } from "./openings.js";
import { BLOCK_TEMPLATES, templateOf } from "./sections.js";

const BLOCKS = BLOCK_TEMPLATES.map(([key, name]) => [`block:${key}`, name]);
/** Сами двери впереди блоков: их ищут чаще. */
const DOORS_FIRST = ["block:door", "block:glassdoor", "block:pair", "block:portal"];
const BALCONY = [...DOORS_FIRST.map((key) => BLOCKS.find(([k]) => k === key)), ...BLOCKS.filter(([key]) => !DOORS_FIRST.includes(key))];
const WINDOWS = OPENING_STYLES.window.filter(([key]) => key !== "block");
const PLAIN = new Set(["arch", "round", "empty"]);
/** [раздел, [[вид, название]]] */
export const OPENING_KINDS = Object.freeze([
  ["Балконные двери и блоки", BALCONY],
  ["Окна", WINDOWS],
  ["Двери", OPENING_STYLES.door.filter(([key]) => !PLAIN.has(key))],
  ["Проёмы без двери", OPENING_STYLES.door.filter(([key]) => PLAIN.has(key))],
]);
const [balcony, windows, doors, plain] = OPENING_KINDS;
/** Какие разделы предлагает инструмент плана. */
export const TOOL_KINDS = Object.freeze({ door: [doors, balcony, plain], window: [windows, balcony], balcony: [balcony, ["Окна от пола и раздвижные",
  WINDOWS.filter(([key]) => ["french", "panoramic", "slider"].includes(key))]] });
/** Вид проёма в этом перечне; собранный вручную блок остаётся «своей схемой». */
export const kindKey = (o) => {
  if (!o.sections) return styleOf(o);
  const key = templateOf(o);
  return key ? `block:${key}` : "block";
};
