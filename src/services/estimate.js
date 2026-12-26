/** Расчёт отделочных материалов по модели. Всё считается по граням стен в чистоте. */
import { round, sum } from "../core/utils.js";
import { ESTIMATE_DEFAULTS, FINISH_MAP, FLOOR_MAP } from "../data/materials.js";
import { facesOf, wallFaces } from "./faces.js";
import { clearFloor } from "./walls.js";
import { mainPart, zoneKey, zoneParts } from "./zones.js";

const NO_FLOOR = "plain";
const decimal = (value) => String(value).replace(".", ",");

/** @returns {{rooms: object[], totals: object[]}} ведомость по помещениям и сводная закупка */
export function estimate(data, options = {}) {
  const settings = { ...ESTIMATE_DEFAULTS, ...options };
  const { wallHeight } = data.settings;
  const faces = wallFaces(data);
  const zones = [...new Map(data.rooms.filter((r) => r.kind !== "balcony").map((r) => [zoneKey(r), mainPart(data.rooms, r)])).values()];
  const rooms = zones.map((room) => {
    const own = facesOf(faces, room);
    const doors = sum(own, (f) => sum(f.openings.filter((o) => o.sill < 0.05), (o) => o.width));
    const finishes = new Map();
    for (const face of own) {
      const area = Math.max(0, face.length * wallHeight - sum(face.openings, (o) => o.width * o.height));
      finishes.set(face.finish.type, (finishes.get(face.finish.type) ?? 0) + area);
    }
    return {
      name: room.name, floor: room.floor ?? NO_FLOOR, floorArea: clearFloor(data, zoneParts(data.rooms, room)),
      perimeter: sum(own, (f) => f.length), plinth: Math.max(0, sum(own, (f) => f.length) - doors), finishes, wallArea: sum([...finishes.values()], (v) => v),
    };
  });
  return { rooms, totals: totals(rooms, settings) };
}

function totals(rooms, options) {
  const floors = new Map();
  const walls = new Map();
  for (const room of rooms) {
    floors.set(room.floor, (floors.get(room.floor) ?? 0) + room.floorArea);
    for (const [type, area] of room.finishes) walls.set(type, (walls.get(type) ?? 0) + area);
  }
  const rows = [];
  for (const [id, area] of floors) {
    const { name, waste } = FLOOR_MAP.get(id);
    rows.push({ name: id === NO_FLOOR ? "Покрытие пола (не выбрано)" : name, net: area, waste, gross: area * (1 + waste / 100), unit: "м²" });
  }
  for (const [id, area] of walls) rows.push(wallRow(FINISH_MAP.get(id), area, options));
  const plinth = sum(rooms, (r) => r.plinth);
  const gross = plinth * 1.05;
  rows.push({ name: "Плинтус", net: plinth, waste: 5, gross, unit: "м", pieces: `${Math.ceil(gross / options.plinthLength)} шт. по ${decimal(options.plinthLength)} м` });
  rows.push({ name: "Потолок", net: sum(rooms, (r) => r.floorArea), waste: 0, gross: sum(rooms, (r) => r.floorArea), unit: "м²" });
  return rows;
}
function wallRow({ id, name, waste }, area, options) {
  const gross = area * (1 + waste / 100);
  const row = { name: `${name}, стены`, net: area, waste, gross, unit: "м²" };
  if (id === "paint") row.pieces = `${decimal(round(gross * options.paintLayers * options.paintRate, 1))} л, слоёв: ${options.paintLayers}`;
  if (id === "wallpaper") row.pieces = `${Math.ceil(gross / (options.rollWidth * options.rollLength))} рул. ${decimal(options.rollWidth)} × ${decimal(options.rollLength)} м`;
  return row;
}
