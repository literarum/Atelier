/** Правки отделки и исполнения: материалы поверхностей и частей, настройки моделей, конструкция и столешница. */
import { round } from "../core/utils.js";
import { CATALOG_MAP } from "../data/catalog.js";
import { SURFACE_MAP } from "../data/surfaces.js";
import { ZONE_FINISH, itemOf, setWallProp } from "./editing.js";
import { furnish, modelOf } from "./furnish.js";
import { kindOf, usualOf } from "../data/options.js";
import { finishOf } from "./finish.js";
import { mountFor, shapeFor } from "./kind-place.js";
import { roomSlots, objectSlots, openingSlots, pointSlots } from "./slots.js";
import { usualOptions } from "./usual.js";
import { centred, onPlan, worktopBox } from "./worktop.js";
import { zoneParts } from "./zones.js";

export function setOptional(item, key, value) {
  if (value === "" || value === undefined || value === null || value === false) delete item[key];
  else item[key] = value;
}
const choiceOf = ({ id, color }) => (color ? { id, color } : id);
const finishValue = ({ id, color, lay }) => ({ type: id, color: color || SURFACE_MAP.get(id).color, ...(lay && { lay }) });

/** Меняет отделку. target — «slot» для части предмета либо имя поверхности помещения или стены. choice === null возвращает исходный материал. */
export function setMaterial(project, selection, target, slot, choice) {
  const item = itemOf(project, selection);
  if (!item) return;
  if (selection.kind === "wall") setWallProp(project, item, target, choice ? finishValue(choice) : undefined);
  else if (selection.kind === "room") {
    for (const part of zoneParts(project.rooms, item)) {
      if (target === "floor") {
        setOptional(part, "floor", choice?.id);
        setOptional(part, "lay", choice?.lay);
        part.color = choice ? choice.color || SURFACE_MAP.get(choice.id).color : SURFACE_MAP.get(finishOf("plain")[0]).color;
      } else if (target.endsWith("Material")) setOptional(part, target, choice && choiceOf(choice));
      else setOptional(part, target, choice && finishValue(choice));
    }
  } else {
    const mats = { ...item.mats };
    if (choice) mats[slot] = choiceOf(choice);
    else delete mats[slot];
    setOptional(item, "mats", Object.keys(mats).length ? mats : null);
    // Цвет предмета на плане повторяет его основную часть.
    if (selection.kind === "object" && slot === tintOf(item)) item.color = choice ? choice.color || SURFACE_MAP.get(choice.id).color : CATALOG_MAP.get(item.type).color;
  }
}
/** Часть, по которой предмет узнают на плане: основная, а если её у модели нет — первая из имеющихся. */
function tintOf(o) {
  const spec = furnish(o);
  const main = CATALOG_MAP.get(o.type).tint ?? (["cabinet", "kitchenrun"].includes(spec.model[0]) ? "front" : "main");
  const slots = objectSlots(o, spec).map(({ slot }) => slot);
  return slots.includes(main) ? main : slots[0];
}

/** Что сейчас выбрано для строки «Материалы». @returns {object | undefined} */
export function materialAt(data, selection, item, target, slot) {
  if (selection.kind === "room") return roomSlots(item).find((row) => row.target === target);
  const rows = selection.kind === "object" ? objectSlots(item, furnish(item)) : selection.kind === "opening" ? openingSlots(item) : pointSlots(item);
  return rows.find((row) => row.slot === slot);
}

/** Настройка исполнения: значение из каталога в проект не записывается. */
export function setParam(o, key, value) {
  const [name, own] = modelOf({ ...o, params: undefined });
  const usual = own[key] ?? usualOf(name, kindOf({ ...own, ...o.params }), key) ?? usualOptions(o).values[key];
  const params = { ...o.params };
  if (key === "kind") place(o, mountFor(o, name, o.params?.kind ?? kindOf(own), value || kindOf(own)));
  if (key === "form") place(o, shapeFor(o, name, kindOf({ ...own, ...o.params }), o.params?.form ?? own.form, value || own.form));
  if (value === "" || value === usual || (value === false && usual === undefined)) delete params[key];
  else params[key] = value;
  setOptional(o, "params", Object.keys(params).length ? params : null);
}
function place(o, fit) {
  if (!fit) return;
  const { z, ...size } = fit;
  resizeFromBack(o, size);
  if (z === undefined) delete o.z;
  else o.z = z;
}
/** Все настройки — как в каталоге. */
export function resetParams(o) {
  if (o.params?.form) setParam(o, "form", "");
  if (o.params?.kind) setParam(o, "kind", "");
  delete o.params;
}
/** Общее исполнение для всей зоны. */
export function setZone(project, room, key, value) {
  if (!ZONE_FINISH.includes(key)) return;
  for (const part of zoneParts(project.rooms, room)) setOptional(part, key, value);
}

/** Собранный шкаф: новая конструкция, размеры и материалы. Задняя стенка остаётся на месте. */
export function setCabinet(o, { build, size, mats, worktop }) {
  resizeFromBack(o, size);
  o.build = build;
  setOptional(o, "worktop", worktop && build.top ? { ...worktop, fit: [o.w, o.d] } : null);
  delete o.params;
  setOptional(o, "mats", mats && Object.keys(mats).length ? mats : null);
  const front = mats?.front;
  if (front) o.color = front.color ?? SURFACE_MAP.get(front.id ?? front).color;
}
export function resizeFromBack(o, { w, d, h }) {
  const [x, y] = onPlan(o, [0, (d - o.d) / 2]);
  Object.assign(o, { x: round(x), y: round(y), w: round(w), d: round(d), h: round(h) });
}

/**
 * Записывает столешницу. У отдельной столешницы габариты предмета повторяют контур, поэтому он ставится
 * серединой в начало координат, а предмет сдвигается: на плане всё остаётся на своих местах.
 */
export function setWorktop(o, spec) {
  if (!spec) {
    delete o.worktop;
    return;
  }
  if (modelOf(o)[0] !== "worktop") {
    o.worktop = { ...spec, fit: [o.w, o.d] };
    return;
  }
  const { shift, ...fields } = freeWorktop(spec);
  const [x, y] = onPlan(o, shift);
  Object.assign(o, { x: round(x), y: round(y), ...fields });
}
/** Отдельная столешница как предмет: габариты по контуру, начало координат в его середине. */
export function freeWorktop(spec) {
  const [next, dx, dy] = centred(spec);
  const box = worktopBox(next);
  const [w, d] = [round(box.w), round(box.d)];
  return { w, d, h: round(spec.t), worktop: { ...next, fit: [w, d] }, shift: [dx, dy] };
}
