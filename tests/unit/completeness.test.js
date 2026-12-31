/** Полнота: у каждого предмета своё имя и настройки, каждое слово из запроса что-то находит, движение без пружин, дерево проекта не устарело. */
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { projectTree } from "../../scripts/build-tree.mjs";
import { buildModel } from "../../src/components/render/models/index.js";
import { CATALOG } from "../../src/data/catalog.js";
import { EXTRA } from "../../src/data/options-extra.js";
import { kindOf, optionsOf } from "../../src/data/options.js";
import { newObject } from "../../src/services/editing.js";
import { furnish } from "../../src/services/furnish.js";
import { hintsFor, matcher } from "../../src/services/search.js";
import { usualOptions } from "../../src/services/usual.js";

const ROOT = new URL("../../", import.meta.url);

test("имена предметов не повторяются", () => {
  const names = new Map();
  for (const { type, name } of CATALOG) names.set(name, [...(names.get(name) ?? []), type]);
  assert.deepEqual([...names].filter(([, types]) => types.length > 1), []);
});

test("у каждого предмета есть хотя бы две собственные настройки, кроме размеров, цвета и материалов", () => {
  const bare = [];
  for (const { type } of CATALOG) {
    const o = newObject(type);
    const [name, params] = furnish(o).model;
    // Корпусная мебель и столешницы собираются в мастерских: секции, ящики, контур и вырезы.
    if (["worktop", "cabinet"].includes(name)) continue;
    const { idle } = usualOptions(o);
    const own = optionsOf(name, kindOf(params)).filter(([key]) => !idle.has(key));
    if (own.length < 2) bare.push(`${type}: ${own.map(([key]) => key)}`);
  }
  assert.deepEqual(bare, []);
});

/** Число вершин и границы: любое дополнение добавляет детали. */
function weight(model) {
  let count = 0;
  for (const parts of [model.still, ...model.moving.map((m) => m.parts)]) for (const geometry of parts.values()) count += geometry.attributes.position.count;
  return count;
}
test("каждое дополнение меняет предмет и не спорит с другими настройками", () => {
  const items = CATALOG.map((item) => ({ item, spec: furnish(newObject(item.type)) }));
  const problems = [];
  for (const [name, list] of Object.entries(EXTRA)) for (const [key, , values, kinds] of list) for (const kind of kinds ?? [null]) {
    const found = items.find(({ spec }) => spec.model[0] === name && (kind === null || (kindOf(spec.model[1]) ?? "") === kind));
    if (!found) {
      problems.push(`${name}:${kind} — нет предмета`);
      continue;
    }
    const { size, model: [, params] } = found.spec;
    const same = optionsOf(name, kindOf(params)).filter((option) => option[0] === key).length;
    if (same !== 1) problems.push(`${name}:${kind} ${key} — настройка встречается ${same} раз`);
    if (weight(buildModel(size, [name, { ...params, [key]: values ? values[1][0] : true }])) === weight(buildModel(size, [name, params]))) problems.push(`${name}:${kind} ${key} — ничего не меняет`);
  }
  assert.deepEqual(problems, []);
});

const WORDS = `лампа на тумбу,шторы,гардины,крючки,вешалка,гардероб,ручка,сантехника,радиатор,батарея,труба,сливное отверстие,затирка,ламинат,плед,постельное бельё,зеркало,дверь,окно,плинтус,наличник,встроенный шкаф,
шкаф-купе,платяной шкаф,книги,аквариум,мягкая игрушка,подушка,монитор,картина,когтеточка,свеча,стул,фигурка,экран под ванну,держатель туалетной бумаги,полотенцесушитель,полка,корзина,ведро,холодильник,канализация,вентиляция,
диван,ящик,коробка,шкатулка,пылесос,гантели,тренажёр,инструменты,лестница,сушилка,мыльница,мыло,полка в ванную,крючок в ванную,газовая плита,варочная панель,мусорный контейнер,швабра,бытовая химия,утюг,гладильная доска,ковёр,
вентилятор,бра,кондиционер,игровая приставка,ноутбук,планшет,телефон,пульт,столик,провод,кабель-канал,счётчик,щиток,светодиодная лента,гирлянда,органайзер,подоконник,цветы,обувь,чемодан,фен,штукатурка,удлинитель,сетевой фильтр,
стеллаж,этажерка,тёплый пол,стяжка,кирпичная перегородка,короб,люк,счётчик воды,котёл,газовая колонка,электросамокат,тарелка,чашка,бокал,вилка,ложка,дрель,ригель,балка,арка,пандус,робот-пылесос,люстра,спот,розетка,выключатель,
цветок,тапочки,горшок,стульчик для кормления,пеленальный стол,вантуз,веник,совок,прищепки,ножницы,очки,лупа,пальто,шапка,кукла,лего,поводок,бритва,рояль,playstation,led лента,wi-fi,сигнализация,кофеварка,спортивный инвентарь,ручка для письма,
балконная дверь,натяжной потолок,вентканал,душевая штора,глазок`.split(",").map((word) => word.trim());
test("каждое слово из пожеланий находит предмет или место, где это настраивают", () => {
  const lost = WORDS.filter((word) => {
    const matches = matcher(word);
    return !CATALOG.some((item) => matches(`${item.name} ${item.sub} ${item.group}`)) && !hintsFor(word).length;
  });
  assert.deepEqual(lost, []);
  assert.deepEqual(hintsFor("диван"), []);
  assert.deepEqual(hintsFor(""), []);
});

test("движение интерфейса: 100, 300 или 500 мс, без пружин", async () => {
  const folder = new URL("assets/styles/", ROOT);
  const files = (await readdir(folder, { recursive: true })).filter((file) => file.endsWith(".css"));
  for (const file of files) {
    const css = await readFile(new URL(file, folder), "utf8");
    for (const [, line] of css.matchAll(/(?:transition|animation)[a-z-]*:\s*([^;]+);/g)) {
      for (const [time] of line.matchAll(/(?<![\w-])\d*\.?\d+m?s\b/g)) assert.ok(["0s", "100ms", "300ms", "500ms"].includes(time), `${file}: ${line}`);
      assert.ok(!/\b(?:width|height|inline-size|block-size|top|left|margin|padding)\b/.test(line), `${file}: движется не transform — ${line}`);
    }
    for (const [, curve] of css.matchAll(/cubic-bezier\(([^)]+)\)/g)) assert.ok(curve.split(",").every((v) => Number(v) >= 0 && Number(v) <= 1), `${file}: пружина ${curve}`);
  }
});

test("дерево проекта описывает каждый файл", async () => {
  const { text, silent } = await projectTree();
  assert.deepEqual(silent, []);
  assert.equal(await readFile(new URL("docs/PROJECT_TREE.md", ROOT), "utf8"), text, "выполните npm run tree");
});

test("у отражённой техники время на дисплее читается, а не зеркалится", () => {
  const shown = (mirror) => {
    const spec = furnish({ ...newObject("microwave"), mirror });
    const array = buildModel(spec.size, spec.model).still.get("screen").attributes.position.array;
    const xs = [];
    for (let i = 0; i < array.length; i += 3) xs.push(Math.round((mirror ? -1 : 1) * array[i] * 1e4) / 1e4);
    return xs;
  };
  const centre = (xs) => (Math.min(...xs) + Math.max(...xs)) / 2;
  // «12:45» несимметрично: слева узкая единица. Порядок точек от середины надписи должен совпасть с обычным предметом.
  const profile = (xs) => [...new Set(xs.map((x) => Math.round((x - centre(xs)) * 1e3)))].sort((a, b) => a - b);
  assert.deepEqual(profile(shown(true)), profile(shown(false)));
});
