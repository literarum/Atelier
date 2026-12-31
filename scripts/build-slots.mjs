/**
 * Собирает каждую модель каталога и записывает, из каких частей она состоит: по этому списку
 * панель свойств предлагает материалы только для того, что у предмета действительно есть.
 * Запуск: npm run slots.
 */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { readFile, writeFile } from "node:fs/promises";
import { CATALOG } from "../src/data/catalog.js";
import { DETAILS, kindOf, optionsOf, SLOTS } from "../src/data/options.js";
import { POINT_MODELS } from "../src/data/point-models.js";
import { newObject } from "../src/services/editing.js";
import { furnish } from "../src/services/furnish.js";
import { buildModel } from "../src/components/render/models/index.js";

const WORKERS = 3;
const KNOWN = [...Object.keys(SLOTS), ...Object.keys(DETAILS)];
const slotsOf = (size, model) => {
  const { still, moving } = buildModel(size, model);
  const all = new Set([...still.keys(), ...moving.flatMap((m) => [...m.parts.keys()])]);
  return { slots: KNOWN.filter((slot) => all.has(slot)), moves: moving.length > 0 };
};
/** Части каталожных исполнений и всех их вариантов для каждой share-й модели из of. */
function survey(share, of) {
  const [types, moving, models] = [{}, [], {}];
  const add = (name, slots) => (models[name] = [...new Set([...(models[name] ?? []), ...slots])]);
  const done = new Set();
  CATALOG.forEach((item, index) => {
    const { size, model: [name, params] } = furnish(newObject(item.type));
    const kind = name + kindOf(params);
    const first = !done.has(kind);
    done.add(kind);
    if (index % of !== share) return;
    const usual = slotsOf(size, [name, params]);
    if (usual.moves) moving.push(item.type);
    types[item.type] = usual.slots.join(" ");
    add(name, usual.slots);
    // Для изменённого исполнения — все части, которые встречаются хотя бы в одном варианте.
    if (first) for (const [key, , values] of optionsOf(name, kindOf(params))) {
      for (const value of Array.isArray(values) ? values.map(([v]) => v) : values ? [values.max] : [true]) add(name, slotsOf(size, [name, { ...params, [key]: value }]).slots);
    }
  });
  return { types, moving, models };
}
if (!isMainThread) {
  parentPort.postMessage(survey(workerData.share, WORKERS));
  parentPort.close();
} else {
const parts = await Promise.all(Array.from({ length: WORKERS }, (_, share) => new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: { share } }).once("message", done).once("error", fail))));
const types = Object.assign({}, ...parts.map((part) => part.types));
const byType = Object.fromEntries(CATALOG.map(({ type }) => [type, types[type]]));
const movable = new Set(parts.flatMap((part) => part.moving));
const moving = CATALOG.map(({ type }) => type).filter((type) => movable.has(type));
const byModel = {};
for (const { model: [name] } of CATALOG.map((item) => furnish(newObject(item.type)))) byModel[name] ??= KNOWN.filter((slot) => parts.some((part) => part.models[name]?.includes(slot)));
const points = {};
for (const [kind, [gen, params, w, d, h]] of Object.entries(POINT_MODELS)) points[kind] = slotsOf({ w, d, h }, [gen, params]).slots.join(" ");
const table = (name, note, map) => `/** ${note} */\nexport const ${name} = Object.freeze({\n${lines(Object.entries(map).map(([k,
  v]) => `${/^\w+$/.test(k) ? k : `"${k}"`}: "${Array.isArray(v) ? v.join(" ") : v}"`))}\n});\n`;
function lines(list) {
  const out = [""];
  // Длинный список частей занимает несколько строк, чтобы файл оставался читаемым.
  for (const entry of list.map((text) => (text.length > 190 ? text.replace(/^(.{1,180}) /, '$1 " +\n    "') : text))) {
    if (out.at(-1).length + entry.length > 206) out.push("");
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
}
