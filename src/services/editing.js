/** Правки проекта. Каждая функция меняет переданную копию и бросает Error с понятным текстом. */
import { CATALOG_MAP, COLORS, LIMITS } from "../core/constants.js";
import { finite, isHexColor, round, uid } from "../core/utils.js";
import { contains } from "./geometry.js";
import { checkOpening, doorLeaf, markEstimated, openingError } from "./openings.js";
import { findPlacement, placementTargets } from "./placement.js";
import { generateWalls } from "./walls.js";
import { zoneKey, zoneParts } from "./zones.js";

const COLLECTIONS = { room: "rooms", object: "objects", opening: "openings", annotation: "annotations" };
const PROJECT_TEXT = ["title", "address"];
const WALL_FIELDS = ["wallHeight", "wallThickness"];

export const itemOf = (project, { kind, id }) => project[COLLECTIONS[kind]].find((item) => item.id === id);

function parseNumber(raw) {
  const value = String(raw).trim() === "" ? Number.NaN : Number(raw);
  if (!finite(value)) throw Error("Введите числовое значение");
  return value;
}

/** Поле без выделения относится к проекту, иначе — к выделенному элементу. */
export function applyField(project, selection, field, raw) {
  if (selection) applyItemField(project, selection, field, raw);
  else if (PROJECT_TEXT.includes(field)) project.meta[field] = String(raw).trim().slice(0, LIMITS[field]);
  else if (WALL_FIELDS.includes(field)) {
    project.settings[field] = parseNumber(raw);
    if (project.openings.some((o) => o.sill + o.height > project.settings.wallHeight)) {
      throw Error("Высота стены меньше существующего проёма");
    }
  }
}

function applyItemField(project, selection, field, raw) {
  const item = itemOf(project, selection);
  if (!item) throw Error("Элемент не найден");
  if (field === "name") {
    const name = String(raw).trim().slice(0, LIMITS.roomName);
    if (!name) throw Error("Название не может быть пустым");
    item.name = name;
  } else if (field === "color") {
    if (!isHexColor(raw)) throw Error("Некорректный цвет");
    const targets = selection.kind === "room" ? zoneParts(project.rooms, item) : [item];
    for (const target of targets) target.color = raw;
  } else if (selection.kind === "opening") {
    applyOpeningField(project, item, field, parseNumber(raw));
  } else {
    if (item.locked && ["x", "y", "rotation"].includes(field)) throw Error("Сначала снимите закрепление");
    const value = parseNumber(raw);
    item[field] = field === "rotation" ? round(((value % 360) + 360) % 360) : value;
  }
}

function applyOpeningField(project, opening, field, value) {
  opening[field] = value;
  // Полотно не может быть шире проёма: при сужении проёма оно сужается вместе с ним.
  if (field === "width" && opening.kind === "door" && doorLeaf(opening) > value - 0.04) {
    opening.leafWidth = round(Math.max(0.35, value - 0.11));
  }
  markEstimated(opening);
  const error = openingError(opening, project);
  if (error) throw Error(error);
}

export function createRoom(rect, name = "Новое помещение") {
  return { id: uid(), name, x: round(rect.x, 6), y: round(rect.y, 6), w: round(rect.w, 6), d: round(rect.d, 6), color: COLORS.newRoom };
}

/** Предмет каталога в первом помещении, где для него есть место, либо null. */
export function placeFromCatalog(project, type, selectedRoom) {
  const { w, d, h, color } = CATALOG_MAP.get(type);
  for (const room of placementTargets(type, project.rooms, selectedRoom)) {
    const object = { id: uid(), type, x: 0, y: 0, w, d, h, rotation: 0, color, locked: false };
    if (findPlacement(object, room, project)) return { object, room };
  }
  return null;
}

export function duplicateObject(project, source) {
  const room = project.rooms.find((r) => contains(r, source.x, source.y));
  const copy = { ...source, id: uid(), locked: false };
  return room && findPlacement(copy, room, project) ? copy : null;
}

export function removeItem(project, selection) {
  if (selection.kind === "room") {
    removeZone(project, itemOf(project, selection));
    return;
  }
  const key = COLLECTIONS[selection.kind];
  project[key] = project[key].filter((item) => item.id !== selection.id);
}

/** Вместе с зоной уходят её мебель и проёмы, оставшиеся без стены. */
function removeZone(project, room) {
  const parts = zoneParts(project.rooms, room);
  project.rooms = project.rooms.filter((r) => zoneKey(r) !== zoneKey(room));
  project.objects = project.objects.filter((o) => !parts.some((part) => contains(part, o.x, o.y)));
  const walls = generateWalls(project.rooms);
  project.openings = project.openings.filter((o) => !checkOpening(o, walls, project.openings));
}

export function clearProject(project) {
  Object.assign(project, { rooms: [], objects: [], openings: [], annotations: [] });
  project.meta = { ...project.meta, title: "Новый проект", address: "" };
  delete project.meta.calibration;
}
