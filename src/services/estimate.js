/** Расчёт отделочных материалов по модели. Всё считается по граням стен в чистоте. */
import { round, sum } from "../core/utils.js";
import { ESTIMATE_DEFAULTS } from "../data/materials.js";
import { facesOf, wallFaces } from "./faces.js";
import { finishInfo, floorTiles } from "./finish.js";
import { trimGoods } from "./quantities-fit.js";
import { clearFloor } from "./walls.js";
import { isOutdoor, mainPart, zoneKey, zoneParts } from "./zones.js";

const NO_FLOOR = "plain";
const decimal = (value) => String(value).replace(".", ",");

/** @returns {{rooms: object[], totals: object[]}} ведомость по помещениям и сводная закупка */
export function estimate(data, options = {}) {
  const rooms = roomQuantities(data);
  return { rooms, totals: totals(rooms, { ...ESTIMATE_DEFAULTS, ...options }) };
}

/** Площади и длины по помещениям. balcony добавляет балкон, но только с той отделкой, которую ему назначили явно. */
export function roomQuantities(data, { balcony = false } = {}) {
  const { wallHeight } = data.settings;
  const faces = wallFaces(data);
  const zones = [...new Map(data.rooms.filter((r) => balcony || r.kind !== "balcony").map((r) => [zoneKey(r), mainPart(data.rooms, r)])).values()];
  return zones.map((room) => {
    const outdoor = isOutdoor(room);
    const own = facesOf(faces, room);
    const doors = sum(own, (f) => sum(f.openings.filter((o) => o.sill < 0.05), (o) => o.width));
    const finishes = new Map();
    for (const face of own) {
      if (outdoor && !face.wall[face.key] && !face.room.finish) continue;
      const area = Math.max(0, face.length * wallHeight - sum(face.openings, (o) => o.width * o.height));
      const { type, lay } = face.finish;
      const entry = finishes.get(type) ?? { area: 0, lay };
      finishes.set(type, { ...entry, area: entry.area + area });
    }
    const perimeter = sum(own, (f) => f.length);
    const skirting = room.plinth === "none" || (outdoor && !room.plinth) ? 0 : Math.max(0, perimeter - doors);
    return {
      key: zoneKey(room), id: room.id, outdoor, name: room.name, floor: room.floor ?? NO_FLOOR, lay: room.lay, floorArea: clearFloor(data, zoneParts(data.rooms, room)), tiles: floorTiles(data, room),
      perimeter, plinth: skirting, trim: trimGoods(room), finishes, wallArea: sum([...finishes.values()], (v) => v.area),
      cornice: ["cove", "step", "light"].includes(room.cornice) ? perimeter : 0, ceiling: room.ceiling?.type ?? "",
    };
  });
}

/** Складывает площади одинаковых покрытий; ключ учитывает раскладку: у ёлочки и прямой укладки разный запас. */
function gather(list) {
  const map = new Map();
  for (const { type, lay, area, tiles } of list) {
    const key = JSON.stringify([type, lay?.layout, lay?.size]);
    const row = map.get(key) ?? { type, lay, area: 0, tiles: [] };
    row.area += area;
    row.tiles.push(tiles);
    map.set(key, row);
  }
  return [...map.values()];
}

function totals(rooms, options) {
  const rows = [];
  for (const { type, lay, area, tiles } of gather(rooms.map((r) => ({ type: r.floor, lay: r.lay, area: r.floorArea, tiles: r.tiles })))) {
    const { waste } = finishInfo(type, lay);
    const row = { name: type === NO_FLOOR ? "Покрытие пола (не выбрано)" : `${titleOf(type, lay)}, пол`, net: area, waste, gross: area * (1 + waste / 100), unit: "м²" };
    if (tiles.every(Boolean)) row.pieces = `целых ${sum(tiles, (t) => t.whole)}, с подрезкой ${sum(tiles, (t) => t.cut)}`;
    rows.push(row);
  }
  for (const { type, lay, area } of gather(rooms.flatMap((r) => [...r.finishes].map(([key, v]) => ({ type: key, lay: v.lay, area: v.area }))))) rows.push(wallRow(type, lay, area, options));
  const plinth = sum(rooms, (r) => r.plinth);
  const gross = plinth * 1.05;
  rows.push({ name: "Плинтус", net: plinth, waste: 5, gross, unit: "м", pieces: `${Math.ceil(gross / options.plinthLength)} шт. по ${decimal(options.plinthLength)} м` });
  const cornice = sum(rooms, (r) => r.cornice);
  if (cornice) rows.push({ name: "Потолочный карниз", net: cornice, waste: 10, gross: cornice * 1.1, unit: "м" });
  for (const { type, area } of gather(rooms.map((r) => ({ type: r.ceiling, area: r.floorArea })))) rows.push({ name: type ? `${titleOf(type)}, потолок` : "Потолок", net: area, waste: 0, gross: area, unit: "м²" });
  return rows;
}
function titleOf(type, lay) {
  const { name, base, tile, laid } = finishInfo(type, lay);
  const own = laid && lay?.size && base;
  return own ? `${base.name}, ${tile.map((v) => decimal(round(v * 100, 1))).join(" × ")} см` : name;
}
function wallRow(type, lay, area, options) {
  const { group, waste } = finishInfo(type, lay);
  const gross = area * (1 + waste / 100);
  const row = { name: `${titleOf(type, lay)}, стены`, net: area, waste, gross, unit: "м²" };
  if (group === "Краска") row.pieces = `${decimal(round(gross * options.paintLayers * options.paintRate, 1))} л, слоёв: ${options.paintLayers}`;
  if (group === "Обои") row.pieces = `${Math.ceil(gross / (options.rollWidth * options.rollLength))} рул. ${decimal(options.rollWidth)} × ${decimal(options.rollLength)} м`;
  return row;
}
