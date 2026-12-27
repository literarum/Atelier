/**
 * Единственный источник состояния: проект, выделение, история.
 * Проект неизменяем: каждая правка создаёт новый объект, поэтому откат — это возврат прежней ссылки.
 */
import { deep } from "../core/utils.js";
import { mergeProjects } from "../services/merge.js";
import { projectValid } from "../services/validation.js";
import { allWalls, publish } from "../services/walls.js";
import { zoneKey } from "../services/zones.js";
import { History } from "./history.js";

const COLLECTIONS = { room: "rooms", object: "objects", opening: "openings", annotation: "annotations", point: "points", comment: "comments" };

export class Store {
  constructor(data) {
    this.data = publish(data);
    this.selection = null;
    this.history = new History();
    this.listeners = new Set();
    this.previewBase = null;
    /** Кто-то снаружи может запретить правку: возвращает причину или пустую строку. */
    this.guard = null;
    /** Чужие правки и состояние, к которому каждая из них применилась: нужны отмене. */
    this.received = [];
    this.stamps = new WeakMap();
  }

  /** @param {(reason: "commit"|"preview"|"selection") => void} listener */
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  #emit(reason) {
    for (const listener of this.listeners) listener(reason);
  }

  /** Проект, который можно сохранять: незавершённое перетаскивание в него не входит. */
  get committed() {
    return this.previewBase ?? this.data;
  }
  get selected() {
    return this.selection && this.find(this.selection);
  }
  /** Группа — несколько предметов сразу; стены вычисляются, поэтому ищутся отдельно. */
  find({ kind, id, ids }) {
    if (kind === "group") {
      const items = this.data.objects.filter((o) => ids.includes(o.id));
      return items.length > 1 ? { ids: items.map((o) => o.id), items } : null;
    }
    if (kind === "wall") return allWalls(this.data).find((w) => w.id === id) ?? null;
    return this.data[COLLECTIONS[kind]]?.find((item) => item.id === id) ?? null;
  }

  /**
   * Применяет правку к копии проекта. Функция меняет копию или возвращает новый проект целиком.
   * @returns {{changed: boolean, error?: string}}
   */
  commit(change, { mergeKey } = {}) {
    this.cancelPreview();
    const before = this.data;
    try {
      const draft = deep(before);
      const next = change(draft) ?? draft;
      projectValid(next);
      if (JSON.stringify(next) === JSON.stringify(before)) return { changed: false };
      const refusal = this.guard?.(before, next);
      if (refusal) return { changed: false, error: refusal };
      this.#replace(next, before, mergeKey);
      return { changed: true };
    } catch (error) {
      return { changed: false, error: error.message || "Изменение отклонено" };
    }
  }
  #replace(next, before, mergeKey) {
    this.stamps.set(before, this.received.length);
    this.data = publish(next);
    this.history.record(before, mergeKey);
    this.#dropMissingSelection();
    this.#emit("commit");
  }

  /** Промежуточный кадр перетаскивания: без полной проверки и без записи в историю. */
  preview(kind, id, patch) {
    this.previewBase ??= this.data;
    const key = COLLECTIONS[kind];
    this.data = { ...this.data, [key]: this.data[key].map((item) => (item.id === id ? { ...item, ...patch } : item)) };
    this.#emit("preview");
  }
  /** То же для правок, затрагивающих несколько элементов. */
  previewProject(project) {
    this.previewBase ??= this.data;
    this.data = publish(project);
    this.#emit("preview");
  }
  finishPreview() {
    if (!this.previewBase) return { changed: false };
    const next = this.data;
    this.data = this.previewBase;
    this.previewBase = null;
    const result = this.commit(() => deep(next));
    if (!result.changed) this.#emit("commit");
    return result;
  }
  cancelPreview() {
    if (!this.previewBase) return;
    this.data = this.previewBase;
    this.previewBase = null;
    this.#emit("preview");
  }

  /** Открывает другой проект: история прежнего к нему не относится. */
  reset(project) {
    this.cancelPreview();
    this.data = publish(project);
    this.selection = null;
    this.history = new History();
    this.received = [];
    this.#emit("commit");
  }

  /** Принимает версию с чужими правками. В историю они не попадают: отмена возвращает только своё. */
  receive(project) {
    this.cancelPreview();
    this.received.push({ before: this.data, after: project });
    this.data = publish(project);
    this.#dropMissingSelection();
    this.#emit("commit");
  }
  /** Переносит на прежнее состояние чужие правки, пришедшие после него. */
  #withReceived(snapshot) {
    const missed = this.received.slice(this.stamps.get(snapshot) ?? this.received.length);
    return missed.reduce((project, { before, after }) => mergeProjects(before, project, after).project, snapshot);
  }

  undo() {
    return this.#travel("undo");
  }
  redo() {
    return this.#travel("redo");
  }
  #travel(direction) {
    this.cancelPreview();
    const next = this.history[direction](this.data);
    if (!next) return false;
    this.stamps.set(this.data, this.received.length);
    this.data = publish(this.#withReceived(next));
    this.#dropMissingSelection();
    this.#emit("commit");
    return true;
  }

  /** Безымянная часть составной зоны (label: false) выделяется вместе с основной; exact отключает это. */
  select(selection, { exact = false } = {}) {
    let next = selection && this.find(selection) ? selection : null;
    if (next?.kind === "room" && !exact) {
      const hit = this.find(next);
      const main = hit.label === false && this.data.rooms.find((r) => zoneKey(r) === zoneKey(hit) && r.label !== false);
      if (main) next = { kind: "room", id: main.id };
    }
    this.selection = next;
    this.#emit("selection");
  }
  #dropMissingSelection() {
    if (this.selection && !this.selected) this.selection = null;
  }
}
