/** Хранение проекта в localStorage. Любая операция может бросить: приватный режим, квота, запрет cookies. */
import { STORAGE_KEYS } from "../core/constants.js";
import { deep } from "../core/utils.js";
import { INITIAL } from "../data/initial-project.js";
import { normalizeProject, parseProject } from "./validation.js";

export class ProjectStorage {
  /** @param {() => Storage} getStorage доступ к самому свойству localStorage тоже может бросить SecurityError */
  constructor(getStorage = () => globalThis.localStorage) {
    this.getStorage = getStorage;
    this.damaged = null;
  }

  isAvailable() {
    try {
      const probe = "atelier8_probe";
      this.getStorage().setItem(probe, "1");
      this.getStorage().removeItem(probe);
      return true;
    } catch {
      return false;
    }
  }

  /** Повреждённое сохранение не теряется: перед первой записью оно уходит в резервный ключ. */
  load() {
    let raw = null;
    try {
      raw = this.getStorage().getItem(STORAGE_KEYS.current);
      const project = raw ? parseProject(raw) : normalizeProject(deep(INITIAL));
      // Номер проекта появляется при первом открытии; без записи вторая вкладка получила бы другой.
      if (!raw?.includes(project.meta.id)) this.save(project);
      return project;
    } catch (error) {
      this.damaged = raw;
      console.warn("Сохранённый проект не прочитан:", error);
    }
    return normalizeProject(deep(INITIAL));
  }

  save(data) {
    try {
      const storage = this.getStorage();
      if (this.damaged) {
        storage.setItem(STORAGE_KEYS.recoveryPrefix + Date.now(), this.damaged);
        this.damaged = null;
      }
      storage.setItem(STORAGE_KEYS.current, JSON.stringify(data));
      return true;
    } catch (error) {
      console.warn("Автосохранение недоступно:", error);
      return false;
    }
  }

  /** Последнее повреждённое сохранение — чтобы пользователь мог его скачать. */
  recovery() {
    if (this.damaged) return this.damaged;
    try {
      const storage = this.getStorage();
      const keys = Object.keys(storage).filter((key) => key.startsWith(STORAGE_KEYS.recoveryPrefix)).sort();
      return keys.length ? storage.getItem(keys.at(-1)) : null;
    } catch {
      return null;
    }
  }

  /** Проект, сохранённый предыдущими версиями приложения, либо null. */
  legacy() {
    for (const key of STORAGE_KEYS.legacy) {
      try {
        const raw = this.getStorage().getItem(key);
        if (raw) return parseProject(raw);
      } catch (error) {
        console.warn(`Прежний проект ${key} не прочитан:`, error);
      }
    }
    return null;
  }

  // --- библиотека проектов --------------------------------------------------
  // Открытый проект живёт в STORAGE_KEYS.current, остальные — под собственными ключами.

  /** @returns {{id, title, at, group}[]} все проекты, кроме открытого */
  shelf() {
    try {
      const list = JSON.parse(this.getStorage().getItem(STORAGE_KEYS.library) ?? "[]");
      return Array.isArray(list) ? list.filter((e) => typeof e?.id === "string" && typeof e.title === "string") : [];
    } catch {
      return [];
    }
  }
  /** Кладёт проект на полку. Бросает, если место в браузере закончилось. */
  shelve(project, now = Date.now()) {
    const { id, title = "Без названия", group } = project.meta;
    const storage = this.getStorage();
    try {
      storage.setItem(STORAGE_KEYS.libraryItem + id, JSON.stringify(project));
      storage.setItem(STORAGE_KEYS.library, JSON.stringify([{ id, title, at: now, group }, ...this.shelf().filter((e) => e.id !== id)]));
    } catch {
      throw Error("В браузере закончилось место. Скачайте и удалите старые проекты");
    }
  }
  takeOff(id) {
    const raw = this.getStorage().getItem(STORAGE_KEYS.libraryItem + id);
    if (!raw) throw Error("Проект не найден: возможно, данные сайта были очищены");
    return parseProject(raw);
  }
  forget(id) {
    const storage = this.getStorage();
    storage.setItem(STORAGE_KEYS.library, JSON.stringify(this.shelf().filter((e) => e.id !== id)));
    storage.removeItem(STORAGE_KEYS.libraryItem + id);
  }

  // --- небольшие настройки браузера -----------------------------------------

  readJson(key, fallback) {
    try {
      return JSON.parse(this.getStorage().getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  }
  writeJson(key, value) {
    try {
      this.getStorage().setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
}
