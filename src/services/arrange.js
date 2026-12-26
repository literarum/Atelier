/** Действия над несколькими предметами сразу и буфер обмена. */
import { round, uid } from "../core/utils.js";
import { contains, footprint } from "./geometry.js";

export function groupBounds(objects) {
  const boxes = objects.map(footprint);
  const [x, y] = [Math.min(...boxes.map((b) => b.x)), Math.min(...boxes.map((b) => b.y))];
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, d: Math.max(...boxes.map((b) => b.y + b.d)) - y };
}
export function moveObjects(objects, dx, dy) {
  for (const o of objects) if (!o.locked) Object.assign(o, { x: round(o.x + dx), y: round(o.y + dy) });
}

/** Край или ось, по которой выстраиваются предметы. */
const EDGES = {
  left: (box, area) => [area.x - box.x, 0],
  right: (box, area) => [area.x + area.w - box.x - box.w, 0],
  centerX: (box, area) => [area.x + area.w / 2 - box.x - box.w / 2, 0],
  top: (box, area) => [0, area.y - box.y],
  bottom: (box, area) => [0, area.y + area.d - box.y - box.d],
  centerY: (box, area) => [0, area.y + area.d / 2 - box.y - box.d / 2],
};
export function alignObjects(objects, edge) {
  const area = groupBounds(objects);
  for (const o of objects) moveObjects([o], ...EDGES[edge](footprint(o), area));
}
/** Одинаковые промежутки между предметами вдоль оси. */
export function distributeObjects(objects, axis) {
  if (objects.length < 3) throw Error("Для равных промежутков выберите хотя бы три предмета");
  const size = axis === "x" ? "w" : "d";
  const sorted = [...objects].sort((a, b) => a[axis] - b[axis]);
  const area = groupBounds(objects);
  const gap = (area[size] - sorted.reduce((total, o) => total + footprint(o)[size], 0)) / (sorted.length - 1);
  let at = area[axis];
  for (const o of sorted) {
    const box = footprint(o);
    const shift = at - box[axis];
    moveObjects([o], axis === "x" ? shift : 0, axis === "y" ? shift : 0);
    at += box[size] + gap;
  }
}
/** Поворачивает группу как целое вокруг общего центра. */
export function rotateObjects(objects, degrees) {
  const area = groupBounds(objects);
  const [cx, cy] = [area.x + area.w / 2, area.y + area.d / 2];
  const angle = (degrees * Math.PI) / 180;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  for (const o of objects) {
    if (o.locked) continue;
    const [dx, dy] = [o.x - cx, o.y - cy];
    Object.assign(o, { x: round(cx + dx * c - dy * s), y: round(cy + dx * s + dy * c), rotation: round((((o.rotation + degrees) % 360) + 360) % 360) });
  }
}

/** Копии для вставки со сдвигом: взаимное расположение сохраняется, копия остаётся внутри плана, если это возможно. */
export function pasteObjects(project, copied, step = 1) {
  const offset = 0.2 * step;
  const shifts = [[offset, offset], [-offset, offset], [offset, -offset], [-offset, -offset]];
  const fits = ([dx, dy]) => copied.every((o) => project.rooms.some((r) => contains(r, o.x + dx, o.y + dy)));
  const [dx, dy] = shifts.find(fits) ?? shifts[0];
  return copied.map((o) => ({ ...structuredClone(o), id: uid(), locked: false, x: round(o.x + dx), y: round(o.y + dy) }));
}
