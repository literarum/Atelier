/** Уровни детализации: далёкий предмет рисуется упрощённой моделью, близкий — полной. */
import { buildModel } from "./models/index.js";
import { FAR_ERROR, coarsely } from "./tessellation.js";

/** Упрощённая модель появляется, когда её отклонение меньше этой доли точки экрана, и уходит чуть позже: на границе предмет не мигает. */
const ENTER = 0.7;
const LEAVE = 0.85;

/** Все сетки модели, включая упрощённую. */
export const geometriesOf = (model) => [...model.still.values(), ...model.moving.flatMap((m) => [...m.parts.values()]), ...(model.far ? geometriesOf(model.far) : [])];

/** Ставит сеткам предмета полную или упрощённую форму. */
function swap({ holder, model, far }) {
  const from = far ? model.far : model;
  holder.traverse((node) => {
    if (!node.isMesh) return;
    const { part } = node.parent.userData;
    const pick = (m) => (part === undefined ? m.still : m.moving[part].parts).get(node.userData.slot);
    node.geometry = pick(from) ?? pick(model);
  });
}

/** Возвращает предметам полную форму: для файла AR расстояние до камеры не важно. */
export function restore(items) {
  for (const entry of items) if (entry.far) {
    entry.far = false;
    swap(entry);
  }
}
const partsOf = (model) => [model.still, ...model.moving.map((m) => m.parts)];
/** Насколько упрощение сдвинуло края деталей, м: у мягкой набивки и скомканной ткани — заметнее, чем у твёрдых частей. */
function errorOf(model, far) {
  const others = partsOf(far);
  let most = FAR_ERROR;
  partsOf(model).forEach((slots, i) => slots.forEach((geometry, slot) => {
    const other = others[i]?.get(slot);
    if (!other) return;
    for (const g of [geometry, other]) if (!g.boundingBox) g.computeBoundingBox();
    const [a, b] = [geometry.boundingBox, other.boundingBox];
    for (const key of ["x", "y", "z"]) most = Math.max(most, Math.abs(a.min[key] - b.min[key]), Math.abs(a.max[key] - b.max[key]));
  }));
  return most;
}

/**
 * Выбирает детализацию предметов для точки зрения и достраивает недостающие упрощённые модели до истечения времени.
 * @param items предметы сцены; height — высота кадра в точках
 * @returns {boolean} остались ли несобранные модели
 */
export function refine(items, camera, height, milliseconds) {
  const end = performance.now() + milliseconds;
  const scale = (height / (2 * Math.tan((camera.fov * Math.PI) / 360)));
  let left = false;
  for (const entry of items.values()) {
    const { model, spec, item } = entry;
    const { w, d, h } = spec.size;
    const away = Math.hypot(camera.position.x - item.x, camera.position.y - ((spec.y ?? item.z ?? 0) + h / 2), camera.position.z - item.y) - Math.hypot(w, d, h) / 2;
    const small = () => away > 0 && (scale * (model.farError ?? FAR_ERROR)) / away < (entry.far ? LEAVE : ENTER);
    const far = small();
    if (far === Boolean(entry.far)) continue;
    if (far && !model.far) {
      if (performance.now() > end) {
        left = true;
        continue;
      }
      model.far = coarsely(() => buildModel(spec.size, spec.model));
      model.farError = errorOf(model, model.far);
      if (!small()) continue;
    }
    entry.far = far;
    swap(entry);
  }
  return left;
}
