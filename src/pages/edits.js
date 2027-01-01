/** Правки проекта по действиям пользователя: поля, перетаскивание, инструменты, группы, буфер обмена. */
import { DOOR_PRESETS } from "../core/constants.js";
import { html } from "../core/html.js";
import { deep, round } from "../core/utils.js";
import { describeSelection } from "../components/inspector/panels.js";
import { CATALOG_MAP, itemName, KITCHEN_MODULES } from "../data/catalog.js";
import { optionsOf } from "../data/options.js";
import { editComment, newComment } from "../services/comments.js";
import { setCover } from "../services/curtains.js";
import { alignObjects, distributeObjects, moveObjects, pasteObjects, rotateObjects } from "../services/arrange.js";
import { renameArticle, setLine } from "../services/budget-edit.js";
import {
  applyField, createPolygonRoom, createRoom, createWall, duplicateObject, itemOf, mergeRooms, placeFromCatalog,
  removeItem, setKitchenModules, setWallProp, splitZone, toPolygon,
} from "../services/editing.js";
import { freeWorktop, resetParams, resizeFromBack, setCabinet, setMaterial, setOptional, setParam, setWorktop, setZone } from "../services/finishing.js";
import { setCeiling } from "../services/ceiling.js";
import { trimUsual } from "../services/finish.js";
import { setFit } from "../services/fit.js";
import { modelOf } from "../services/furnish.js";
import { contains } from "../services/geometry.js";
import { applyDoorPreset, changeStyle, checkOpening, DOOR_USUAL, fitIntoWall, joinedBlock, markEstimated, openingError, openingOnWall, sashesOf, styleOf, withId } from "../services/openings.js";
import { customArticle as articleOf } from "../services/quantities-items.js";
import { partition } from "../services/repair.js";
import { insertVertex, moveWall, removeVertex } from "../services/reshape.js";
import { newPoint } from "../services/utilities.js";
import { allWalls } from "../services/walls.js";
import { mainPart, zoneParts } from "../services/zones.js";

const ROOM_CONFLICTS = new Set(["Комнаты пересекаются", "Некорректные или пересекающиеся проёмы"]);
const ROTATE_STEP = 15;

export class Edits {
  constructor(studio) {
    this.studio = studio;
    this.clipboard = [];
    this.pasted = 0;
  }
  get store() {
    return this.studio.store;
  }

  /** @returns {boolean} изменился ли проект */
  commit(change, options) {
    const result = this.store.commit(change, options);
    if (result.error) this.studio.notify(result.error);
    return result.changed;
  }
  #add(kind, collection, item) {
    const added = this.commit((project) => void project[collection].push(item));
    if (added) {
      this.studio.setTool("select");
      this.studio.select({ kind, id: item.id });
    }
    return added;
  }

  // --- добавление ---------------------------------------------------------

  /** @param source тип из каталога или описание своего предмета @returns {boolean} добавлен ли предмет */
  addObject(source) {
    const { data, selection, selected } = this.store;
    const name = typeof source === "string" ? CATALOG_MAP.get(source).name : source.name;
    const placed = data.rooms.length && placeFromCatalog(data, source, selection?.kind === "room" ? selected : null);
    if (!data.rooms.length) this.studio.notify("Сначала создайте помещение");
    else if (!placed) this.studio.notify(`Для предмета «${name}» нет свободного места`);
    else if (this.#add("object", "objects", placed.object)) {
      this.studio.notify(`${name}: добавлено в помещение «${placed.room.name}»`);
      return true;
    }
    return false;
  }
  /** Предмет, перенесённый из каталога на план. */
  dropObject(object) {
    const { rooms } = this.store.data;
    if (!rooms.some((r) => contains(r, object.x, object.y))) this.studio.notify("Отпустите предмет внутри помещения");
    else this.#add("object", "objects", object);
  }
  createRoom(rect) {
    this.#add("room", "rooms", createRoom(rect));
  }
  createPolygon(points) {
    try {
      this.#add("room", "rooms", createPolygonRoom(points));
    } catch (error) {
      this.studio.notify(error.message);
    }
  }
  createWall(p, q) {
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.1) this.studio.notify("Перегородка должна быть не короче 10 см");
    else {
      const { repair, plan } = this.studio;
      const kind = plan.variant.wall || (repair.building ? "drywall" : "");
      this.#add("wall", "walls", kind ? partition(p, q, kind) : createWall(p, q));
    }
  }
  placeOpening({ opening, error }) {
    if (!opening) this.studio.notify(error);
    else this.#add("opening", "openings", { ...withId(opening), ...(this.studio.repair.building && { status: "new" }) });
  }
  /** Дверь, окно или блок в свободном месте выделенной стены. */
  addOnWall(style) {
    this.placeOpening(openingOnWall(this.store.selected, style, this.store.data));
  }
  /** Дверь и окна выделенной стены становятся одним балконным блоком. */
  joinOnWall() {
    const { opening, error, rest } = joinedBlock(this.store.selected, this.store.data);
    if (!opening) this.studio.notify(error);
    else if (this.commit((project) => void (project.openings = [...structuredClone(rest), opening]))) this.studio.select({ kind: "opening", id: opening.id });
  }
  placeStructure(object) {
    if (object) this.#add("object", "objects", object);
  }
  /** Точки ставят сериями, поэтому инструмент остаётся включённым. */
  placePoint({ point, error }) {
    if (!point) {
      this.studio.notify(error);
      return;
    }
    const added = newPoint(point);
    if (this.commit((project) => {
      project.points.push(added);
      project.settings.utilities = true;
    })) this.studio.select({ kind: "point", id: added.id }, { quiet: true });
  }
  addMeasurement(line) {
    if (Math.hypot(line.x2 - line.x1, line.y2 - line.y1) < 0.01) this.studio.notify("Отметьте две разные точки");
    else this.#add("annotation", "annotations", withId(line));
  }
  /** Имя в подписи — то же, что видят участники совместной работы. */
  get #author() {
    return this.studio.preferences.personName || "Без имени";
  }
  placeComment(hit, at) {
    if (hit?.kind === "comment") {
      this.studio.setTool("select");
      this.studio.select(hit);
      return;
    }
    const added = newComment(at, this.#author);
    if (!this.commit((project) => {
      project.comments.push(added);
      project.settings.comments = true;
    })) return;
    this.studio.setTool("select");
    this.studio.select({ kind: "comment", id: added.id });
    document.getElementById("field-text")?.focus();
  }
  #editComment(field, value) {
    const { id } = this.store.selection;
    this.commit((project) => editComment(project, id, field, value, this.#author));
  }
  insertVertex(index, point) {
    const { selection } = this.store;
    this.commit((project) => void insertVertex(itemOf(project, selection), index, point));
  }

  // --- свойства -----------------------------------------------------------

  changeField(field, value) {
    if (this.store.selection?.kind === "comment") {
      this.#editComment(field, value);
      return;
    }
    const { selection } = this.store;
    const { error } = this.store.commit((project) => {
      const before = selection && itemOf(project, selection);
      const name = before?.type === "custom" && articleOf(before);
      const result = applyField(project, selection, field, value);
      // Цена своего предмета записана под его названием и переходит вместе с ним.
      if (name && field === "name") renameArticle(project, name, articleOf(before));
      return result;
    });
    if (!error) return;
    const isRoomGeometry = selection?.kind === "room" && ROOM_CONFLICTS.has(error);
    this.studio.notify(isRoomGeometry ? "Помещение задело бы соседнее или потеряло проём. Подвиньте общую стену на плане или используйте «Сдвинуть общую границу»." : error);
  }
  changeControl(name, value) {
    const { selection } = this.store;
    const [key, index] = name.split("-");
    this.commit((project) => {
      const item = itemOf(project, selection);
      if (selection.kind === "wall") setWallProp(project, item, key, value);
      else if (selection.kind === "comment") editComment(project, item.id, "done", value, this.#author);
      else CONTROLS[key](item, value, project, ["param", "fit", "trim", "shell"].includes(key) ? index : Number(index));
    });
  }

  /** Правки из окон выбора материала и мастерских. @returns {string | undefined} текст ошибки для окна */
  #apply(change) {
    return this.store.commit(change).error;
  }
  setMaterial(selection, target, slot, choice) {
    return this.#apply((project) => void setMaterial(project, selection, target, slot, choice));
  }
  setWiring(patch) {
    return this.#apply((project) => void (project.wiring = { ...project.wiring, ...patch }));
  }
  /** Правка одной линии щита; пустые поля возвращают автоматический подбор. */
  setLine(key, patch) {
    const lines = { ...this.store.data.wiring?.lines };
    const own = Object.fromEntries(Object.entries({ ...lines[key], ...patch }).filter(([, v]) => v !== undefined));
    delete lines[key];
    if (Object.keys(own).length) lines[key] = own;
    return this.setWiring({ lines });
  }
  /** Недостающие точки сетей ставятся одной правкой: её можно отменить целиком. */
  addPoints(list) {
    return this.#apply((project) => void project.points.push(...list.map(newPoint)));
  }
  setCeiling(id, over) {
    return this.#apply((project) => void setCeiling(project, itemOf(project, { kind: "room", id }), over));
  }
  setBlock(id, value) {
    return this.#apply((project) => {
      const o = itemOf(project, { kind: "opening", id });
      Object.assign(o, { style: "block", sill: 0, width: value.width, height: value.height, sections: value.sections });
      for (const key of ["fit", "mats"]) setOptional(o, key, value[key]);
      markEstimated(o);
      fitIntoWall(o, allWalls(project));
      const error = openingError(o, project);
      if (error) throw Error(error);
    });
  }
  /** Своя схема остекления одной стены балкона; null возвращает общую. */
  setGlass(wall, value) {
    const glass = value && { sections: value.sections, ...(value.fit && { fit: value.fit }), ...(value.mats && { mats: value.mats }) };
    return this.#apply((project) => void setWallProp(project, allWalls(project).find((w) => w.id === wall.id), "glass", glass ?? undefined));
  }
  setCabinet(id, result) {
    return this.#apply((project) => void setCabinet(itemOf(project, { kind: "object", id }), result));
  }
  setKitchen(id, { modules, w, d, h, upper, params, mats, worktop }) {
    return this.#apply((project) => {
      const o = itemOf(project, { kind: "object", id });
      resizeFromBack(o, { w, d, h });
      Object.assign(o, { modules, upper: Boolean(upper) });
      for (const [key, value] of Object.entries({ params, mats, worktop })) setOptional(o, key, value);
    });
  }
  /** Поля нового предмета-столешницы. */
  freeWorktop(spec) {
    const { shift, ...fields } = freeWorktop(spec);
    return fields;
  }
  setWorktop(id, spec, material) {
    return this.#apply((project) => {
      const item = itemOf(project, { kind: "object", id });
      setWorktop(item, spec);
      if (material) setMaterial(project, { kind: "object", id }, "slot", material.slot, material);
    });
  }

  /** Действия кнопок панели свойств, которые меняют проект. */
  run(action, { value, index }) {
    const { selection } = this.store;
    const change = {
      toPolygon: (item) => void toPolygon(item),
      removeVertex: (item) => void removeVertex(item, Number(index)),
      optionsReset: resetParams,
      fitReset: (item) => void delete item.fit,
      shellReset: (item, project) => void setZone(project, item, "shell", undefined),
      trimReset: (item, project) => void setZone(project, item, "trim", undefined),
      splitZone: (item, project) => void splitZone(project, item),
      moduleAdd: (item) => void setKitchenModules(item, [...item.modules, { kind: "base", w: 0.6 }]),
      moduleRemove: (item) => void setKitchenModules(item, item.modules.toSpliced(Number(index), 1)),
      moduleMove: (item) => {
        const from = Number(index);
        const modules = [...item.modules];
        modules.splice(from + Number(value), 0, ...modules.splice(from, 1));
        setKitchenModules(item, modules);
      },
    }[action];
    if (change) this.commit((project) => change(itemOf(project, selection), project));
  }

  // --- предметы и группы --------------------------------------------------

  /** Выделенные предметы: один или группа. */
  get #objects() {
    const { selection, selected } = this.store;
    return selection?.kind === "object" ? [selected] : selection?.kind === "group" ? selected.items : [];
  }
  /** Правка незакреплённых предметов выделения. @returns {boolean} есть ли что менять */
  #changeObjects(change, options) {
    const ids = new Set(this.#objects.filter((o) => !o.locked).map((o) => o.id));
    if (!ids.size) {
      if (this.#objects.length) this.studio.notify("Предмет закреплён");
      return this.#objects.length > 0;
    }
    this.commit((project) => void change(project.objects.filter((o) => ids.has(o.id))), options);
    return true;
  }
  rotate(direction, quarter = false) {
    const step = direction * (quarter ? 90 : ROTATE_STEP);
    return this.#changeObjects((objects) => rotateObjects(objects, step), { mergeKey: `rotate:${this.#objects.map((o) => o.id)}` });
  }
  align(edge) {
    this.#changeObjects((objects) => alignObjects(objects, edge));
  }
  distribute(axis) {
    this.#changeObjects((objects) => distributeObjects(objects, axis));
  }

  /** Сдвиг выделенного стрелками. @returns {boolean} false, если двигать нечего */
  nudge([dx, dy], multiplier) {
    const { selection, selected, data } = this.store;
    if (!selected) return false;
    // Точный шаг — один миллиметр, обычный — ячейка сетки.
    const step = multiplier ? data.settings.grid * multiplier : 0.001;
    const mergeKey = `nudge:${selection.id ?? selection.ids}`;
    if (this.#objects.length) return this.#changeObjects((objects) => moveObjects(objects, dx * step, dy * step), { mergeKey });
    if (selection.kind === "opening") {
      const at = round(selected.at + (selected.axis === "v" ? dy : dx) * step);
      if (at !== selected.at && !checkOpening({ ...selected, at }, allWalls(data), data.openings)) {
        this.commit((project) => {
          const item = itemOf(project, selection);
          item.at = at;
          markEstimated(item);
        }, { mergeKey });
      }
      return true;
    }
    if (selection.kind === "point") {
      this.commit((project) => {
        const item = itemOf(project, selection);
        Object.assign(item, { x: round(item.x + dx * step), y: round(item.y + dy * step) });
      }, { mergeKey });
      return true;
    }
    if (selection.kind === "wall" && !selected.balconyExterior) return this.#nudgeWall(selected, dx * step, dy * step, mergeKey);
    return false;
  }
  #nudgeWall(wall, dx, dy, mergeKey) {
    // Стена двигается только поперёк себя: у вертикальной положительный сдвиг направлен влево.
    const delta = wall.axis === "v" ? -dx : dy;
    if (delta) this.commit((project) => moveWall(project, allWalls(project).find((w) => w.id === wall.id), delta), { mergeKey });
    return true;
  }

  duplicate() {
    const items = this.#objects;
    if (items.length === 1) {
      const copy = duplicateObject(this.store.data, items[0]);
      if (copy) this.#add("object", "objects", copy);
      else this.studio.notify("Рядом нет свободного места для копии");
    } else if (items.length) this.#insertCopies(pasteObjects(this.store.data, items));
  }
  copy() {
    if (!this.#objects.length) return false;
    this.clipboard = deep(this.#objects);
    this.pasted = 0;
    this.studio.notify(this.clipboard.length === 1 ? `Скопировано: ${itemName(this.clipboard[0])}` : `Скопировано предметов: ${this.clipboard.length}`);
    return true;
  }
  paste() {
    if (!this.clipboard.length) return false;
    this.pasted += 1;
    this.#insertCopies(pasteObjects(this.store.data, this.clipboard, this.pasted));
    return true;
  }
  #insertCopies(copies) {
    if (this.commit((project) => void project.objects.push(...copies))) this.studio.selectMany(copies.map((o) => o.id));
  }

  removeSelection() {
    const { selection, selected } = this.store;
    if (!selected) return;
    if (selection.kind === "wall" && !selected.free) {
      this.studio.notify("Стена между помещениями исчезает при их объединении. Чтобы показать снос, выберите «Снести» в свойствах");
      return;
    }
    const remove = () => {
      this.commit((project) => removeItem(project, selection));
      this.studio.select(null);
    };
    if (selection.kind !== "room") {
      // Удаление одного элемента обратимо, поэтому лишний вопрос не нужен.
      const { title } = describeSelection(selection, selected);
      remove();
      this.studio.notify(`${title}: удалено.`, { label: "Вернуть", run: () => this.studio.undo() });
      return;
    }
    this.studio.dialog.open({
      title: `Удалить «${selected.name}»?`,
      body: html`<p>Вместе с помещением уйдут все его части, мебель внутри и проёмы, оставшиеся без стены. Действие можно отменить.</p>`,
      action: "Удалить",
      danger: true,
      onConfirm: remove,
    });
  }
}

/** Свойства, которые меняются переключателями и списками. */
const CONTROLS = {
  locked: (item, value) => (item.locked = value),
  flip: (item, value) => markEstimated(Object.assign(item, { flip: value })),
  hinge: (item, value) => markEstimated(Object.assign(item, { hinge: value })),
  measured(item, value) {
    markEstimated(item);
    if (value) Object.assign(item, { confidence: "measured", measurementDate: new Date().toISOString() });
  },
  doorPreset(item, value, project) {
    const preset = DOOR_PRESETS.find((p) => p.id === value);
    if (preset) applyDoorPreset(item, preset, project);
  },
  style(item, value, project) {
    // «Своя схема» в списке — это то, что уже есть.
    if (value !== "block") changeStyle(item, value, project);
  },
  status: (item, value) => setOptional(item, "status", value === "existing" ? "" : value),
  variant(item, value) {
    const { w, d, h, variants } = CATALOG_MAP.get(item.type);
    const [, width, depth, height] = [["", w, d, h], ...variants][Number(value)] ?? [];
    if (width) Object.assign(item, { w: width, d: depth, h: height });
  },
  costMode(item, value, project) {
    const usual = item.build ? "parts" : "whole";
    setLine(project, { key: `object:${item.id}` }, { mode: value === usual ? undefined : value });
  },
  upper: (item, value) => (item.upper = value),
  link: (item, value) => setOptional(item, "link", value),
  moduleKind(item, kind, project, index) {
    const { widths } = KITCHEN_MODULES[kind];
    const { w } = item.modules[index];
    setKitchenModules(item, item.modules.with(index, { kind, w: widths.includes(w) ? w : widths.reduce((best, v) => (Math.abs(v - w) < Math.abs(best - w) ? v : best)) }));
  },
  moduleWidth: (item, value, project, index) => setKitchenModules(item, item.modules.with(index, { ...item.modules[index], w: Number(value) })),
  plinth: (item, value, project) => setZone(project, item, "plinth", value === "mid" ? "" : value),
  cornice: (item, value, project) => setZone(project, item, "cornice", value === "none" ? "" : value),
  shell(item, value, project, key) {
    setFit("shell", item, "shell", key, value);
    setZone(project, item, "shell", item.shell);
  },
  roomKind(item, value, project) {
    for (const part of zoneParts(project.rooms, item)) setOptional(part, "kind", value);
  },
  design: (item, value) => setOptional(item, "design", value === (styleOf(item) === "entry" ? "entry" : "flat") ? "" : value),
  fit(item, value, project, key) {
    if (key === "n" && Number(value) === sashesOf({ ...item, fit: { ...item.fit, n: undefined } }).length) value = "";
    setFit(item.kind, item, "fit", key, value, DOOR_USUAL[styleOf(item)]);
  },
  trim(item, value, project, key) {
    setFit("trim", item, "trim", key, value, trimUsual(item));
    setZone(project, item, "trim", item.trim);
  },
  mirror: (item, value) => setOptional(item, "mirror", value),
  cover: (item, value) => setCover(item, Number(value) / 100),
  open: (item, value) => (item.kind ? (item.open = value) : setOptional(item, "open", value)),
  lit: (item, value) => setOptional(item, "off", !value),
  param(item, raw, project, key) {
    const spec = optionsOf(modelOf(item)[0], modelOf(item)[1].kind).find(([k]) => k === key)[2];
    setParam(item, key, spec && !Array.isArray(spec) && raw !== "" ? Number(String(raw).replace(",", ".")) : Array.isArray(spec) ? (spec.find(([v]) => String(v) === raw)?.[0] ?? "") : raw);
  },
  mergeWith(item, id, project) {
    const other = project.rooms.find((r) => r.id === id);
    if (other) mergeRooms(project, item, mainPart(project.rooms, other));
  },
};
