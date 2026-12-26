/** Поиск проблем в планировке. Ничего не исправляет — только сообщает. */
import { isFlat, itemName as nameOf } from "../data/catalog.js";
import { blocksDoor, doorsHit, hitsWall, objectsOverlap, standsInside } from "./occupancy.js";
import { sameLevel } from "./placement.js";
import { projectValid } from "./validation.js";
import { activeWalls } from "./walls.js";
import { isConnected, zoneKey, zoneParts, zoneRows } from "./zones.js";

/** Замечания к одному предмету; тексты показываются и в инспекторе, и в общем отчёте. */
export function objectWarnings(o, data) {
  const warnings = [];
  if (!standsInside(o, data.rooms)) warnings.push("габарит выходит за границы пола");
  if (isFlat(o)) return warnings;
  if (activeWalls(data).some((w) => !w.balconyExterior && hitsWall(o, w, data))) {
    warnings.push("пересечение с условной толщиной стены");
  }
  if (blocksDoor(o) && doorsHit(o, data).length) warnings.push("пересечение с сектором открывания двери");
  for (const other of data.objects) {
    if (other.id !== o.id && !isFlat(other) && sameLevel(o, other) && objectsOverlap(o, other, 0.015)) {
      warnings.push(`пересечение с предметом «${nameOf(other)}»`);
    }
  }
  return warnings;
}

/** @returns {{severity: string, text: string}[]} */
export function diagnose(data) {
  const findings = [];
  const add = (severity, text) => findings.push({ severity, text });
  try {
    projectValid(data);
  } catch (error) {
    add("Ошибка модели", error.message);
  }
  if (!data.rooms.length) add("Внимание", "план пока не содержит помещений");
  for (const o of data.objects.filter((item) => !isFlat(item))) {
    for (const text of objectWarnings(o, data)) add("Проверить", `${nameOf(o)}: ${text}`);
  }
  for (const zone of zoneRows(data).filter((g) => g.parts > 1)) {
    const parts = data.rooms.filter((r) => zoneKey(r) === zone.key);
    if (!isConnected(parts)) add("Проверить", `${zone.name}: части зоны не соединены`);
  }
  for (const r of data.rooms.filter((room) => room.label === false)) {
    if (!zoneParts(data.rooms, r).some((part) => part.label !== false)) {
      add("Проверить", `участок «${r.name}» потерял основную часть составного помещения`);
    }
  }
  return findings;
}
