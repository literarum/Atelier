/** Предмет из каталога под курсором, пока его не отпустили на план. */
import { round } from "../../core/utils.js";
import { newObject } from "../../services/editing.js";
import { footprint } from "../../services/geometry.js";
import { snapBox } from "../../services/snapping.js";

/** Показывает предмет под курсором. @returns {boolean} над планом ли курсор */
export function showGhost(view, source, clientX, clientY) {
  const box = view.canvas.getBoundingClientRect();
  const over = document.elementFromPoint(clientX, clientY) === view.canvas;
  view.ghost = null;
  view.clearHints();
  if (over) {
    const { data } = view.store;
    const world = view.toWorld({ x: clientX - box.left, y: clientY - box.top });
    const object = newObject(source, view.snap(world.x), view.snap(world.y));
    if (data.settings.snap) {
      const { dx = 0, dy = 0, guides } = snapBox(footprint(object), data, new Set(), Math.min(0.12, 9 / view.camera.scale));
      Object.assign(object, { x: round(object.x + dx), y: round(object.y + dy) });
      view.guides = guides;
    }
    view.ghost = object;
  }
  view.requestDraw();
  return over;
}
/** @returns предмет в месте, где его отпустили, либо null */
export function takeGhost(view) {
  const { ghost } = view;
  view.ghost = null;
  view.clearHints();
  view.requestDraw();
  return ghost;
}
