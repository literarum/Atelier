/** Стек отмены. Хранит ссылки: состояния проекта неизменяемы, копировать их не нужно. */
import { LIMITS } from "../core/constants.js";

const MERGE_WINDOW_MS = 800;

export class History {
  constructor(limit = LIMITS.historyDepth, now = Date.now) {
    this.limit = limit;
    this.now = now;
    this.past = [];
    this.future = [];
    this.lastMerge = { key: null, time: 0 };
  }
  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.future.length > 0;
  }
  /** Серия однотипных мелких правок (сдвиг стрелками) с общим mergeKey отменяется одним шагом. */
  record(before, mergeKey = null) {
    const time = this.now();
    const merges = mergeKey && mergeKey === this.lastMerge.key && time - this.lastMerge.time < MERGE_WINDOW_MS;
    this.lastMerge = { key: mergeKey, time };
    this.future = [];
    if (merges) return;
    this.past.push(before);
    if (this.past.length > this.limit) this.past.shift();
  }
  undo(current) {
    return this.#move(this.past, this.future, current);
  }
  redo(current) {
    return this.#move(this.future, this.past, current);
  }
  #move(from, to, current) {
    if (!from.length) return null;
    this.lastMerge = { key: null, time: 0 };
    to.push(current);
    return from.pop();
  }
}
