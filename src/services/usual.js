/** Что стоит за словом «обычное» в настройках предмета: по таблице, которую собирает npm run usual. */
import { CATALOG_MAP } from "../data/catalog.js";
import { kindOf, optionsOf } from "../data/options.js";
import { usualWords } from "../data/usual.js";
import { modelOf } from "./furnish.js";

const parse = (text, spec) => (!spec ? text === "true" : Array.isArray(spec) ? spec.find(([value]) => String(value) === text)?.[0] : Number(text));

/** @returns {{values: object, idle: Set<string>}} values — обычные значения, idle — настройки, которые сейчас ничего не меняют */
export function usualOptions(o) {
  const [name, own] = modelOf({ ...o, params: undefined });
  const item = CATALOG_MAP.get(o.type);
  const kind = o.params?.kind ?? kindOf(own);
  const catalogued = !o.shape && kind === kindOf(own);
  const specs = new Map(optionsOf(name, kind).map(([key, , spec]) => [key, spec]));
  // Числа вроде высоты сиденья модель подбирает по габаритам, поэтому для других размеров они неизвестны.
  const sized = catalogued && ["w", "d", "h"].every((side) => Math.abs(o[side] - item[side]) < 0.001);
  const values = {};
  const idle = new Set();
  for (const word of usualWords(catalogued ? o.type : "", `${name}:${kind ?? ""}`)) {
    const [, key, sign, rest] = /^(\w+)([=!])(.*)$/.exec(word);
    if (!specs.has(key)) continue;
    const spec = specs.get(key);
    if (sign === "!") {
      // У предмета других размеров настройка может пригодиться: у широкой кровати есть место для ящиков.
      if (sized && !rest.split(",").some((other) => o.params?.[other] !== undefined)) idle.add(key);
    } else if (!spec || Array.isArray(spec) || spec.light || sized) values[key] = parse(rest, spec);
  }
  // У каретной стяжки спинка цельная, пока отдельные подушки не выбраны явно.
  if (o.params?.tufted) delete values.loose;
  return { values, idle };
}
