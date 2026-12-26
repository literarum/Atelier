/** Отделка помещений: какая поверхность лежит на полу, стене и потолке, как она уложена и как называется. */
import { finite, isHexColor } from "../core/utils.js";
import { CORNICE_USUAL, PLINTH_USUAL } from "../data/fit-options.js";
import { LEGACY_NAMES, LEGACY_SURFACES } from "../data/materials.js";
import { COLLECTION_MAP, LAYS, SHAPED_LAYS, SURFACE_MAP } from "../data/surfaces.js";
import { fitOf } from "./fit.js";
import { bounds, outline } from "./geometry.js";
import { triangulate } from "./polygon.js";
import { countTiles } from "./tiles.js";
import { zoneParts } from "./zones.js";

export const PLAIN_FLOOR = "microcement.light";
export const PLAIN_CEILING = "paintmatt.white";

/** Код отделки знаком программе: поверхность из базы либо обозначение прежних версий. */
export const knownFinish = (type) => typeof type === "string" && (SURFACE_MAP.has(type) || Object.hasOwn(LEGACY_SURFACES, type));

const within = (v, min, max) => finite(v) && v >= min && v <= max;
export function layValid(l) {
  return l === undefined || Boolean(l && typeof l === "object" && !Array.isArray(l) &&
    (l.layout === undefined || LAYS.some(([key]) => key === l.layout)) &&
    (l.size === undefined || (Array.isArray(l.size) && l.size.length === 2 && l.size.every((v) => within(v, 0.01, 3)))) &&
    (l.angle === undefined || within(l.angle, -360, 360)) && (l.joint === undefined || within(l.joint, 0, 0.03)) &&
    (l.grout === undefined || isHexColor(l.grout)) &&
    (l.shift === undefined || (Array.isArray(l.shift) && l.shift.length === 2 && l.shift.every((v) => within(v, -5, 5)))));
}
const layOptions = (l) => (l ? Object.fromEntries(Object.entries({
  lay: l.layout, tile: l.size, angle: l.angle || undefined, joint: l.joint, grout: l.grout, shift: l.shift && (l.shift[0] || l.shift[1]) ? l.shift : undefined,
}).filter(([, v]) => v !== undefined)) : {});

/** Чем покрыт пол или стена: код поверхности и её отличия от базы. */
export function finishOf(type, color, lay) {
  const legacy = Object.hasOwn(LEGACY_SURFACES, type) ? LEGACY_SURFACES[type] : null;
  const id = legacy?.id ?? type;
  const base = SURFACE_MAP.get(id);
  return [base ? id : PLAIN_FLOOR, { ...legacy?.options, ...(color && color !== base?.color && { color }), ...(base?.lay && layOptions(lay)) }];
}

/** Плинтус и карниз помещения с размерами. @returns {{plinth: object | null, cornice: object | null}} */
export function trimOf(room) {
  const kind = room.plinth ?? (room.kind === "balcony" ? "none" : "mid");
  const top = room.cornice ?? "none";
  const fit = fitOf("trim", room.trim, trimUsual(room));
  return {
    plinth: kind === "none" ? null : { form: fit.plinthForm, h: fit.plinthH, d: fit.plinthD, lit: fit.plinthLit },
    cornice: top === "none" ? null : { form: top, h: fit.corniceH, d: fit.corniceD },
  };
}
export function trimUsual({ plinth, cornice }) {
  const [plinthH, plinthD] = PLINTH_USUAL[plinth] ?? PLINTH_USUAL.mid;
  const [corniceH, corniceD] = CORNICE_USUAL[cornice] ?? CORNICE_USUAL.step;
  return { plinthH, plinthD, corniceH, corniceD };
}

/** Полное описание покрытия с учётом раскладки. laid — уложено плитками или планками, shaped — форму задаёт сама плитка. */
export function finishInfo(type, lay, color) {
  const [id, options] = finishOf(type, color, lay);
  const s = { ...SURFACE_MAP.get(id), ...options };
  return { ...s, id, angle: (s.turn ?? 0) + (options.angle ?? 0), name: LEGACY_NAMES[type] ?? s.name, laid: Boolean(s.lay && s.tile), shaped: SHAPED_LAYS.includes(s.lay), base: COLLECTION_MAP.get(s.collection) };
}
/** Угол, от которого считается раскладка пола и потолка зоны. */
export function layOrigin(data, room) {
  const box = bounds(zoneParts(data.rooms, room));
  const half = data.settings.wallThickness / 2;
  return [box.x + half, box.y + half];
}
/** Контур зоны в чистоте частями-треугольниками от начала раскладки. */
export function floorShape(data, room) {
  const [ox, oy] = layOrigin(data, room);
  const half = data.settings.wallThickness / 2;
  return zoneParts(data.rooms, room).flatMap((r) => {
    const own = r.points ? outline(r) : [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.d], [r.x, r.y + r.d]];
    const box = bounds(zoneParts(data.rooms, room));
    // Половина стены по внешнему краю зоны под плитку не попадает.
    const clamp = ([x, y]) => [Math.min(box.x + box.w - half, Math.max(box.x + half, x)) - ox, Math.min(box.y + box.d - half, Math.max(box.y + half, y)) - oy];
    return triangulate(own.map(clamp));
  }).filter((t) => t.length === 3);
}
/** Целые и подрезанные плитки пола. @returns {object | null} null — покрытие не поштучное */
export function floorTiles(data, room) {
  const info = finishInfo(room.floor ?? "plain", room.lay);
  if (!room.floor || !info.laid) return null;
  return countTiles(info, floorShape(data, room));
}
