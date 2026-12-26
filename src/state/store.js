/**
 * Единственный источник состояния: проект, выделение, история.
 * Проект неизменяем: каждая правка создаёт новый объект, поэтому откат — это возврат прежней ссылки.
 */
import { deep } from "../core/utils.js";
import { projectValid } from "../services/validation.js";
import { zoneKey } from "../services/zones.js";
import { History } from "./history.js";

const COLLECTIONS = { room: "rooms", object: "objects", opening: "openings", annotation: "annotations" };

export class Store {
  constructor(data) {
    this.data = data;
    this.selection = null;
    this.history = new History();
    this.listeners = new Set();
    this.previewBase = null;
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
  find({ kind, id }) {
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
      this.#replace(next, before, mergeKey);
      return { changed: true };
    } catch (error) {
      return { changed: false, error: error.message || "Изменение отклонено" };
    }
  }
  #replace(next, before, mergeKey) {
    this.data = next;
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
    this.data = next;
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
