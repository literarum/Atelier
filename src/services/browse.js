/** Подбор материалов: какие коллекции подходят части и что нашлось по запросу. */
import { PURPOSE_USES } from "../data/options.js";
import { COLLECTIONS, COLLECTION_MAP, SURFACES, SURFACE_MAP } from "../data/surfaces.js";
import { matcher } from "./search.js";

/** @returns {{collections, groups}} current — код материала, который уже выбран: его раздел показывается всегда */
export function materialsFor(purpose, current) {
  const uses = PURPOSE_USES[purpose] ?? PURPOSE_USES.front;
  const own = SURFACE_MAP.get(current)?.collection;
  const collections = COLLECTIONS.filter((c) => c.id === own || c.use.some((use) => uses.includes(use)));
  return { collections, groups: [...new Set(collections.map((c) => c.group))] };
}
const BY_COLLECTION = Map.groupBy ? Map.groupBy(SURFACES, (s) => s.collection) : SURFACES.reduce((map, s) => map.set(s.collection, [...(map.get(s.collection) ?? []), s]), new Map());

/** @returns {{collection, surfaces}[]} */
export function browse({ collections }, { group = "", query = "", only = null }) {
  const matches = matcher(query);
  if (only) {
    const list = only.map((id) => SURFACE_MAP.get(id)).filter((s) => s && collections.some((c) => c.id === s.collection));
    return list.length ? [{ collection: null, surfaces: list }] : [];
  }
  return collections
    .filter((c) => matches || c.group === group)
    .map((collection) => ({ collection, surfaces: BY_COLLECTION.get(collection.id).filter((s) => !matches || matches(`${s.name} ${s.group}`)) }))
    .filter(({ surfaces }) => surfaces.length);
}

const mm = (v) => String(Math.round(v * 10000) / 10).replace(".", ",");
const GLOSS = [[0.15, "глянцевая"], [0.35, "полуглянцевая"], [0.6, "полуматовая"], [1.01, "матовая"]];
/** Короткая справка о коллекции: размер плитки или планки и блеск. */
export function collectionFacts(id) {
  const c = COLLECTION_MAP.get(id);
  const rough = c.rough ?? 0.6;
  return [c.tile && `${mm(c.tile[0])} × ${mm(c.tile[1])} мм`, c.metal ? "металл" : `поверхность ${GLOSS.find(([limit]) => rough < limit)[1]}`].filter(Boolean).join(", ");
}
