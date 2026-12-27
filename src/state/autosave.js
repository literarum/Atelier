/** Отложенная запись проекта и слежение за правками в соседней вкладке. */
import { STORAGE_KEYS } from "../core/constants.js";

const SAVE_DELAY_MS = 220;

export const SAVE_STATUS = Object.freeze({
  idle: "Локальный проект",
  pending: "Сохранение…",
  saved: "Сохранено в браузере",
  failed: "Автосохранение недоступно — скачайте JSON",
  damaged: "Сохранение повреждено — открыт исходный план",
});

export class Autosave {
  constructor(store, storage, onStatus) {
    Object.assign(this, { store, storage, onStatus, timer: 0, failed: false, foreignChange: false });
    store.subscribe((reason) => reason === "commit" && this.schedule());
    // На мобильных pagehide может не прийти, а visibilitychange приходит при сворачивании.
    addEventListener("pagehide", () => this.flush());
    document.addEventListener("visibilitychange", () => document.hidden && this.flush());
    addEventListener("storage", (event) => {
      if (event.key === STORAGE_KEYS.current && event.newValue) this.foreignChange = true;
    });
    const status = storage.damaged ? "damaged" : storage.isAvailable() ? "idle" : "failed";
    onStatus(status);
  }
  /** Последние правки не попали в память браузера: закрывать страницу рано. */
  get isUnsaved() {
    this.flush();
    return this.failed;
  }
  schedule() {
    this.onStatus("pending");
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), SAVE_DELAY_MS);
  }
  flush() {
    if (!this.timer) return;
    clearTimeout(this.timer);
    this.timer = 0;
    this.failed = !this.storage.save(this.store.committed);
    this.onStatus(this.failed ? "failed" : "saved");
  }
}
