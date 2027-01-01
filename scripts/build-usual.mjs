/**
 * Находит, что стоит за словом «обычное» в настройках каждого предмета каталога: собирает модель со всеми значениями
 * каждой настройки и смотрит, при каком она не отличается от каталожной. Если не отличается ни при каком, настройка
 * для этого предмета бесполезна и в свойствах не показывается, пока не включена та, от которой она зависит.
 * Запуск: npm run usual. С ключом --check=N проверяет каждый N-й предмет и файл не переписывает.
 */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { writeFile } from "node:fs/promises";
import { CATALOG } from "../src/data/catalog.js";
import { kindOf, optionsOf } from "../src/data/options.js";
import { newObject } from "../src/services/editing.js";
import { furnish, modelOf } from "../src/services/furnish.js";
import { Kit } from "../src/components/render/kit.js";
import { buildModel } from "../src/components/render/models/index.js";

const WORKERS = 4;
const kindName = ({ model }) => (model ? `${model[0]}:${kindOf(model[1]) ?? ""}` : "");
/** Больше стольких значений числовой настройки не перебираем: берём их через равные шаги. */
const TRIES = 120;

/** Вместо миллионов вершин верстак записывает, какую деталь, где и с какими размерами его просят сделать. */
const mm = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const PROBES = [0, 0.13, 0.31, 0.5, 0.72, 0.94, 1];
const probe = (f) => (f.length > 1 ? PROBES.flatMap((u) => PROBES.map((v) => f(u, v))) : PROBES.map((t) => f(t)));
const plain = (value) => JSON.stringify(value, (key, v) => (typeof v === "function" ? probe(v) : ArrayBuffer.isView(v) ? [...v].map(mm) : mm(v)));
const real = { box: Kit.prototype.box, cyl: Kit.prototype.cyl };
const sketch = (name) => function draw(slot, ...rest) {
  return this.add(slot, { note: [name, rest] });
};
for (const name of ["cushion", "pillow", "lathe", "ball", "tube", "pipe", "curve", "slab", "panel", "sheet"]) Kit.prototype[name] = sketch(name);
// Дисплей с цифрами верстак собирает сам из своих брусков.
for (const name of ["box", "cyl"]) Kit.prototype[name] = function draw(slot, ...rest) {
  if (slot === "screen") return real[name].call(this, slot, ...rest);
  return name === "box" && rest[1].some((v) => v <= 0) ? this : this.add(slot, { note: [name, rest] });
};
// Посадка на опору и прижатие накладок считаются по вершинам, которых здесь нет, а от настроек зависят только вместе с самими деталями.
for (const name of ["settle", "lean"]) Kit.prototype[name] = function skip() {
  return this;
};
Kit.prototype.press = function press(dir, build) {
  build();
  return true;
};
const geometryNote = ({ note, attributes }) => note ?? attributes.position.array;
Kit.prototype.finish = function finish() {
  const pack = ({ parts }) => [...parts].map(([slot, list]) => [slot, list.map(({ geometry, matrix }) => [geometryNote(geometry), matrix.elements])]);
  return { lights: this.lights, note: plain([pack(this.root), this.moving.map((g) => [g.motion, g.matrix.elements, pack(g)]), this.lights]) };
};

const build = (o, params) => {
  const { size, model } = furnish({ ...o, params });
  try {
    return buildModel(size, model);
  } catch {
    return null;
  }
};
const same = (a, b) => Boolean(a && b) && a.note === b.note;

const valuesOf = (spec, tries = TRIES) => {
  if (!spec) return [true, false];
  if (Array.isArray(spec)) return spec.map(([value]) => value);
  const steps = Math.round((spec.max - spec.min) / spec.step);
  const n = Math.min(steps, tries);
  return Array.from({ length: n + 1 }, (_, i) => Number((spec.min + Math.round((i * steps) / n) * spec.step).toFixed(4)));
};
const lightOf = (model, key) => model.lights[0]?.[{ lm: "power", k: "kelvin" }[key]];

/** Настройки, от которых зависит key: при некоторых их значениях он начинает влиять на модель. */
function awakenedBy(o, key, spec, list) {
  return list.filter(([other, , otherSpec]) => other !== key && !otherSpec?.light && valuesOf(otherSpec, 2).some((value) => {
    const base = build(o, { [other]: value });
    return base && valuesOf(spec, 2).some((v) => !same(base, build(o, { [other]: value, [key]: v })));
  })).map(([other]) => other);
}
/** Значения, при которых модель не отличается от каталожной. Два соседних числа подряд значат, что точного ответа нет. */
function equalTo(o, base, key, spec) {
  const equal = [];
  let last = -2;
  for (const [i, value] of valuesOf(spec).entries()) {
    if (!same(base, build(o, { [key]: value }))) continue;
    equal.push(value);
    if (spec && !Array.isArray(spec) && last === i - 1) break;
    last = i;
  }
  return equal;
}

/** @returns {{kind: string, found: Record<string, {value} | {idle: string[]}>}} по настройкам, о которых есть что сказать */
function inspect(type, memory) {
  const o = newObject(type);
  const [name, own] = modelOf(o);
  const kind = `${name}:${kindOf(own) ?? ""}`;
  const base = build(o);
  const list = optionsOf(name, kindOf(own));
  const found = {};
  for (const [key, , spec, , on] of list) {
    if (spec?.light) {
      const value = lightOf(base, key);
      if (value !== undefined) found[key] = { value };
      continue;
    }
    const idle = valuesOf(spec, 6).every((value) => same(base, build(o, { [key]: value })));
    if (idle) found[key] = { idle: (memory[`${kind}:${key}`] ??= awakenedBy(o, key, spec, list)) };
    else if ((own[key] ?? on) === undefined) {
      const equal = equalTo(o, base, key, spec);
      // Невыбранный флажок и так показан пустым.
      if (!spec && equal[0] === false) continue;
      if (equal.length === 1 || (equal.length && Array.isArray(spec))) found[key] = { value: equal[0] };
    }
  }
  return { kind, found };
}

if (!isMainThread) {
  const { share, every } = workerData;
  const memory = {};
  const out = {};
  // Один вид целиком достаётся одному потоку: зависимости настроек ищутся для вида один раз.
  const kinds = [...new Set(CATALOG.map(kindName))];
  CATALOG.forEach((item, i) => i % every === 0 && kinds.indexOf(kindName(item)) % WORKERS === share && (out[item.type] = inspect(item.type, memory)));
  parentPort.postMessage(out);
  parentPort.close();
} else {
  const every = Number(process.argv.find((a) => a.startsWith("--check="))?.slice(8) ?? 1);
  const parts = await Promise.all(Array.from({ length: WORKERS }, (_, share) => new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: { share, every } }).once("message", done).once("error", fail))));
  const all = Object.assign({}, ...parts);
  const word = (key, { value, idle }) => (idle ? `${key}!${idle.join()}` : `${key}=${value}`);
  const wordsOf = (type) => Object.entries(all[type].found).map(([key, about]) => word(key, about));
  if (every > 1) {
    const { usualWords } = await import("../src/data/usual.js");
    const stale = Object.keys(all).filter((type) => {
      const [now, saved] = [wordsOf(type), usualWords(type, all[type].kind)];
      // Перечень «будильников» находится по первому предмету вида, поэтому сверяется только сам факт.
      const brief = (list) => list.map((w) => w.replace(/!.*/, "!")).sort().join(" ");
      return brief(now) !== brief(saved);
    });
    if (stale.length) throw new Error(`src/data/usual.js устарел (${stale.slice(0, 5).join(", ")}). Выполните npm run usual`);
  } else {
    const kinds = {};
    for (const type of Object.keys(all)) (kinds[all[type].kind] ??= []).push(type);
    const common = {};
    const own = {};
    for (const [kind, types] of Object.entries(kinds)) {
      const count = new Map();
      for (const w of types.flatMap(wordsOf)) count.set(w, (count.get(w) ?? 0) + 1);
      common[kind] = [...count].filter(([, n]) => n * 2 > types.length).map(([w]) => w);
      for (const type of types) {
        const words = wordsOf(type);
        const keyOf = (w) => w.split(/[=!]/)[0];
        const has = new Set(words.map(keyOf));
        // «key» без знака отменяет общее для вида значение.
        const diff = [...words.filter((w) => !common[kind].includes(w)), ...common[kind].map(keyOf).filter((key) => !has.has(key))];
        if (diff.length) own[type] = diff;
      }
    }
    const lines = (map) => Object.entries(map).filter(([, list]) => list.length).map(([key, list]) => `${/^\w+$/.test(key) ? key : `"${key}"`}: "${list.join(" ")}",`)
      .reduce((rows, entry) => (rows.at(-1).length + entry.length > 190 ? [...rows, `  ${entry}`] : [...rows.slice(0, -1), `${rows.at(-1)} ${entry}`]), [" "]).join("\n");
    await writeFile(new URL("../src/data/usual.js", import.meta.url), `/** Создано scripts/build-usual.mjs. Что стоит за словом «обычное» в настройках предметов каталога.
 * «ключ=значение» — каталожное значение; «ключ!a,b» — настройка ничего не меняет, пока не тронуты a или b. */
const KINDS = Object.freeze({
${lines(common)}
});
const TYPES = Object.freeze({
${lines(own)}
});
/** Записи предмета: свои, а чего в них нет — общие для вида модели. */
export function usualWords(type, kind) {
  const own = TYPES[type]?.split(" ") ?? [];
  const taken = new Set(own.map((word) => word.split(/[=!]/)[0]));
  return [...own.filter((word) => /[=!]/.test(word)), ...(KINDS[kind]?.split(" ") ?? []).filter((word) => !taken.has(word.split(/[=!]/)[0]))];
}
`);
    const idle = Object.values(all).flatMap(({ found }) => Object.values(found)).filter((f) => f.idle).length;
    console.log(`Предметов: ${Object.keys(all).length}, бесполезных сейчас настроек: ${idle}`);
  }
}
