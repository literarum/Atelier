/** Ремонт: снос одним нажатием, кисть и готовый стиль. Все функции меняют черновик проекта. */
import { CATALOG_MAP } from "../data/catalog.js";
import { BRUSHES, PARTITION_MAP } from "../data/repair-options.js";
import { SURFACE_MAP } from "../data/surfaces.js";
import { createWall, itemOf, setWallProp } from "./editing.js";
import { setMaterial, setOptional, setZone } from "./finishing.js";
import { project as onLine } from "./lines.js";
import { allWalls, roomsBeside } from "./walls.js";
import { isBalcony, isOutdoor, mainPart } from "./zones.js";

/**
 * Снос. Новая стена исчезает, существующая помечается «снести», повторное нажатие отменяет пометку.
 * @returns {string} что произошло — для сообщения
 */
export function demolish(project, hit) {
  const item = hit && itemOf(project, hit);
  if (!item) return "";
  if (hit.kind === "object") {
    if (CATALOG_MAP.get(item.type)?.group !== "Стройка") return "";
    project.objects = project.objects.filter((o) => o.id !== hit.id);
    return "Конструкция убрана";
  }
  if (hit.kind === "opening") {
    if (item.status === "new") {
      project.openings = project.openings.filter((o) => o.id !== hit.id);
      return "Новый проём убран";
    }
    setOptional(item, "status", item.status === "demolish" ? "" : "demolish");
    return item.status ? "Проём будет заложен" : "Проём остаётся";
  }
  if (hit.kind !== "wall") return "";
  if (item.balconyExterior) return "Ограждение балкона не сносится";
  if (item.free && item.status === "new") {
    project.walls = project.walls.filter((w) => w.id !== hit.id);
    return "Новая стена убрана";
  }
  const back = item.status === "demolish";
  setWallProp(project, item, "status", back ? "existing" : "demolish");
  if (back) return "Стена остаётся";
  return `Стена помечена на снос${{ yes: ". Она несущая: без проекта и согласования её трогать нельзя", no: "" }[item.bearing] ?? ". Проверьте, не несущая ли она"}`;
}
export function partition(p, q, kind) {
  const [, , thickness, material] = PARTITION_MAP.get(kind);
  return createWall(p, q, { thickness, material, status: "new" });
}

/** Кисть. at — точка нажатия: по ней выбирается сторона стены. @returns {boolean} есть ли что красить */
export function paint(project, hit, at, brush, choice) {
  const room = hit?.kind === "room" ? itemOf(project, hit) : null;
  if (brush === "wall") {
    if (hit?.kind !== "wall") return false;
    const wall = allWalls(project).find((w) => w.id === hit.id);
    setMaterial(project, hit, onLine(wall, ...at).across < 0 ? "finishA" : "finishB", undefined, choice);
    return true;
  }
  const target = room ?? besideWall(project, hit, at);
  if (!target) return false;
  const surface = brush === "walls" ? "finish" : brush;
  if (brush === "walls") clearFaces(project, target);
  setMaterial(project, { kind: "room", id: target.id }, surface, undefined, choice);
  return true;
}
function besideWall(project, hit, at) {
  if (hit?.kind !== "wall") return null;
  const wall = allWalls(project).find((w) => w.id === hit.id);
  const { a, b } = roomsBeside(wall, project);
  return onLine(wall, ...at).across < 0 ? a ?? b : b ?? a;
}
/** Отделка отдельных стен перекрыла бы общую. */
function clearFaces(project, room) {
  const main = mainPart(project.rooms, room).id;
  for (const wall of allWalls(project)) {
    const sides = roomsBeside(wall, project);
    for (const [side, key] of [["a", "finishA"], ["b", "finishB"]]) if (sides[side] && mainPart(project.rooms, sides[side]).id === main && wall[key]) setWallProp(project, wall, key, undefined);
  }
}

/** Санузел узнаётся по приборам и названию. */
const isWet = (project, room) => /с\/у|сануз|ванн|душ|туалет/i.test(room.name) || project.objects.some((o) => ["bathtub", "toilet", "shower"].includes(CATALOG_MAP.get(o.type)?.model?.[0]) &&
  o.x >= room.x && o.x <= room.x + room.w && o.y >= room.y && o.y <= room.y + room.d);
/** Стиль на всю квартиру или одно помещение. Открытый балкон не трогается, застеклённый отделывается как комната. */
export function applyStyle(project, style, only = null) {
  const pick = (id) => ({ id, color: "" });
  const rooms = project.rooms.filter((r) => mainPart(project.rooms, r) === r && (!only || mainPart(project.rooms, only).id === r.id));
  for (const room of rooms) {
    if (isOutdoor(room)) continue;
    const { floor, wall } = isWet(project, room) ? style.wet : style;
    clearFaces(project, room);
    const ref = { kind: "room", id: room.id };
    setMaterial(project, ref, "floor", undefined, pick(floor));
    setMaterial(project, ref, "finish", undefined, pick(wall));
    setMaterial(project, ref, "ceiling", undefined, pick(isBalcony(room) ? "paintmatt.white" : style.ceiling));
    setZone(project, room, "plinth", isWet(project, room) ? "none" : style.plinth);
    setZone(project, room, "cornice", style.cornice);
    setZone(project, room, "plinthMaterial", style.plinthMaterial);
  }
  return rooms.length;
}
export const brushUsual = () => Object.fromEntries(BRUSHES.map(([id, , , choice]) => [id, { ...choice, name: SURFACE_MAP.get(choice.id).name }]));
