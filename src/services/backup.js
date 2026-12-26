/** Напоминание скачать файл: данные сайта браузер может удалить без предупреждения. */
import { STORAGE_KEYS } from "../core/constants.js";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Safari удаляет данные сайта после семи дней без посещений, поэтому напоминаем раньше. */
const MAX_AGE_MS = 5 * DAY_MS;
const MAX_EDITS = 60;
const SNOOZE_MS = DAY_MS;

export class Backup {
  constructor(storage, now = Date.now) {
    Object.assign(this, { storage, now });
  }
  #read(id) {
    return this.storage.readJson(STORAGE_KEYS.backup, {})[id] ?? { edits: 0, since: 0, snoozed: 0 };
  }
  #write(id, change) {
    const all = this.storage.readJson(STORAGE_KEYS.backup, {});
    this.storage.writeJson(STORAGE_KEYS.backup, { ...all, [id]: { ...this.#read(id), ...change } });
  }
  /** Учитывает правку. @returns {boolean} пора ли напомнить */
  edited(id) {
    const { edits, since, snoozed } = this.#read(id);
    const start = since || this.now();
    this.#write(id, { edits: edits + 1, since: start });
    const overdue = edits + 1 >= MAX_EDITS || this.now() - start > MAX_AGE_MS;
    return overdue && this.now() - snoozed > SNOOZE_MS;
  }
  snooze(id) {
    this.#write(id, { snoozed: this.now() });
  }
  saved(id) {
    this.#write(id, { edits: 0, since: 0, snoozed: 0, savedAt: this.now() });
  }
  status(id) {
    return this.#read(id);
  }
}
