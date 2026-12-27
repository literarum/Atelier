/**
 * Собирает каждую модель каталога и записывает, из каких частей она состоит: по этому списку
 * панель свойств предлагает материалы только для того, что у предмета действительно есть.
 * Запуск: npm run slots.
 */
import { readFile, writeFile } from "node:fs/promises";
import { CATALOG } from "../src/data/catalog.js";
import { kindOf, optionsOf, SLOTS } from "../src/data/options.js";
import { POINT_MODELS } from "../src/data/point-models.js";
import { newObject } from "../src/services/editing.js";
import { furnish } from "../src/services/furnish.js";
import { buildModel } from "../src/components/render/models/index.js";

const slotsOf = (size, model) => {
  const { still, moving } = buildModel(size, model);
  const all = new Set([...still.keys(), ...moving.flatMap((m) => [...m.parts.keys()])]);
  return Object.keys(SLOTS).filter((slot) => all.has(slot));
};
const byType = {};
const moving = new Set();
const byModel = {};
const add = (name, slots) => (byModel[name] = [...new Set([...(byModel[name] ?? []), ...slots])]);
for (const item of CATALOG) {
  const spec = furnish(newObject(item.type));
  const slots = slotsOf(spec.size, spec.model);
  if (buildModel(spec.size, spec.model).moving.length) moving.add(item.type);
  byType[item.type] = slots.join(" ");
  add(spec.model[0], slots);
}
const done = new Set();
/** Для изменённого исполнения — все части, которые встречаются хотя бы в одном варианте. */
for (const item of CATALOG) {
  const spec = furnish(newObject(item.type));
  const [name, params] = spec.model;
  if (done.has(name + kindOf(params))) continue;
  for (const [key, , values] of optionsOf(name, kindOf(params))) {
    for (const value of Array.isArray(values) ? values.map(([v]) => v) : values ? [values.max] : [true]) add(name, slotsOf(spec.size, [name, { ...params, [key]: value }]));
  }
  done.add(name + kindOf(params));
}
const points = {};
for (const [kind, [gen, params, w, d, h]] of Object.entries(POINT_MODELS)) points[kind] = slotsOf({ w, d, h }, [gen, params]).join(" ");
const table = (name, note, map) => `/** ${note} */\nexport const ${name} = Object.freeze({\n${lines(Object.entries(map).map(([k,
  v]) => `${/^\w+$/.test(k) ? k : `"${k}"`}: "${Array.isArray(v) ? v.join(" ") : v}"`))}\n});\n`;
function lines(list) {
  const out = [""];
  for (const entry of list) {
    if (out.at(-1).length + entry.length > 190) out.push("");
    out[out.length - 1] += `${out.at(-1) ? " " : "  "}${entry},`;
  }
  return out.join("\n");
}
const TARGET = new URL("../src/data/model-slots.js", import.meta.url);
const source = `/** Создано scripts/build-slots.mjs. Части моделей, для которых можно выбрать материал. */
${table("TYPE_SLOTS", "По типу предмета в исполнении из каталога.", byType)}${table("MODEL_SLOTS", "По виду модели во всех исполнениях.", byModel)}${table("POINT_SLOTS", "По виду точки электрики и сантехники.",
  points)}/** Предметы, у которых есть подвижные части. */
export const MOVING = new Set((
${[...moving].reduce((rows, type) => (rows.at(-1).length + type.length > 180 ? [...rows, type] : [...rows.slice(0, -1), `${rows.at(-1)} ${type}`.trim()]), [""]).map((row) => `  "${row} "`).join(" +\n")}
).trim().split(" "));
`;
// С ключом --check файл не переписывается: проверка сообщает, что каталог изменили, а список частей — нет.
if (process.argv.includes("--check")) {
  if (source !== (await readFile(TARGET, "utf8"))) throw new Error("src/data/model-slots.js устарел. Выполните npm run slots");
} else await writeFile(TARGET, source);
