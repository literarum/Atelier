/** Смена вида предмета: навесная раковина на пьедестале встаёт на пол и получает его высоту, напольный котёл поднимается на стену. */
import { round } from "../core/utils.js";
import { CATALOG, CATALOG_MAP } from "../data/catalog.js";
import { kindOf, optionsOf } from "../data/options.js";
import { modelOf } from "./furnish.js";

/** Насколько должны разойтись отметка низа, м, и высота, раз, чтобы прежние размеры новому виду не годились. */
const LIFT = 0.25;
const STRETCH = 1.5;
/** У форм одного вида — ещё и ширина с глубиной: диск гантели и стойка с гантелями не бывают одного размера. */
const RESHAPE = 1.4;
let [samples, shapes] = [null, null];

/** Первый предмет каталога каждого вида — образец размеров и отметки. */
function sampleOf(name, kind) {
  if (!samples) {
    samples = new Map();
    // Детские и миниатюрные варианты — не образец: сначала обычные предметы.
    for (const item of [...CATALOG].sort((a, b) => (a.group === "Детская") - (b.group === "Детская"))) {
      const [model, own] = modelOf({ type: item.type });
      const key = `${model}:${fullKind(model, kindOf(own))}`;
      if (!samples.has(key)) samples.set(key, item);
    }
  }
  return samples.get(`${name}:${fullKind(name, kind)}`);
}
/** Вид, не названный в каталоге, — первый в списке. */
function fullKind(name, kind) {
  if (kind) return kind;
  const spec = optionsOf(name).find(([key]) => key === "kind")?.[2];
  return Array.isArray(spec) ? spec[0][0] : undefined;
}

/** Первый предмет каталога каждой формы одного вида; форма, не названная в каталоге, — первая в списке. */
function shapeOf(name, kind, form) {
  const first = optionsOf(name, kind).find(([key]) => key === "form")?.[2][0][0];
  if (!shapes) {
    shapes = new Map();
    for (const { type } of CATALOG) {
      const [model, own] = modelOf({ type });
      const key = `${model}:${kindOf(own) ?? ""}:${own.form ?? ""}`;
      if (!shapes.has(key)) shapes.set(key, CATALOG_MAP.get(type));
    }
  }
  const find = (value) => shapes.get(`${name}:${kind ?? ""}:${value}`);
  return find(form ?? "") ?? (form === first ? find("") : form ? undefined : find(first));
}
const ratio = (a, b) => Math.max(a / b, b / a);

/**
 * Размеры и отметка предмета o для другой формы того же вида, если прежние ей не подходят.
 * @returns {{w, d, h, z} | null}
 */
export function shapeFor(o, name, kind, before, after) {
  const [from, to] = [shapeOf(name, kind, before), shapeOf(name, kind, after)];
  if (!from || !to || from === to) return null;
  const moved = Math.abs((from.z ?? 0) - (to.z ?? 0)) > LIFT;
  if (!moved && ["w", "d", "h"].every((key) => ratio(from[key], to[key]) <= RESHAPE)) return null;
  const own = CATALOG_MAP.get(o.type);
  const [model, params] = own ? modelOf({ type: o.type }) : [];
  const home = model === name && shapeOf(name, kind, params.form) === to ? own : to;
  return { w: home.w, d: home.d, h: home.h, z: moved ? home.z : o.z };
}

/** Подвес сам тянется до потолка, а его размер выбирают по столу под ним: смена плафона их не трогает. */
const KEEP = new Set(["pendant"]);

/**
 * Размеры и отметка предмета o для нового вида, если прежние ему не подходят.
 * @returns {{w, d, h, z} | null}
 */
export function mountFor(o, name, before, after) {
  const [from, to] = [sampleOf(name, before), sampleOf(name, after)];
  if (!from || !to || from === to || KEEP.has(name)) return null;
  const moved = Math.abs((from.z ?? 0) - (to.z ?? 0)) > LIFT;
  if (!moved && Math.max(from.h / to.h, to.h / from.h) <= STRETCH) return null;
  // Ширину штор задаёт окно. Лампа остаётся на своём столе, а потолочный светильник — у потолка.
  // Возврат к своему виду возвращает и свои размеры из каталога.
  const own = CATALOG_MAP.get(o.type);
  const home = own && fullKind(name, kindOf(modelOf({ type: o.type })[1])) === fullKind(name, after) ? own : to;
  const w = name === "curtain" ? o.w : home.w;
  const kept = name === "ceilinglamp" && o.z !== undefined ? round(o.z + o.h - home.h) : o.z;
  return { w, d: home.d, h: home.h, z: moved ? home.z : kept };
}
