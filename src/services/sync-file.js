/** Общий файл проекта: браузер держит доступ к нему и замечает чужие изменения. Только Chromium на компьютере. */
import { embedImage, extractImage } from "./underlay.js";
import { parseProject } from "./validation.js";

const TYPES = [{ description: "Проект ATELIER 8", accept: { "application/json": [".json"] } }];
export const supportsSharedFile = () => typeof globalThis.showSaveFilePicker === "function";

export class SharedFile {
  constructor(handle) {
    this.handle = handle;
    this.modified = 0;
  }
  get name() {
    return this.handle.name;
  }
  static async create() {
    return new SharedFile(await showSaveFilePicker({ suggestedName: "atelier8-project.json", types: TYPES }));
  }
  static async open() {
    const [handle] = await showOpenFilePicker({ types: TYPES });
    const file = new SharedFile(handle);
    await file.allow();
    return file;
  }
  /** Разрешение на запись спрашивается у пользователя один раз за сеанс. */
  async allow() {
    const mode = { mode: "readwrite" };
    if ((await this.handle.queryPermission?.(mode)) === "granted") return;
    if ((await this.handle.requestPermission?.(mode)) !== "granted") throw Error("Без разрешения на запись файл не подключить");
  }

  /** @returns проект, если файл изменился с прошлого чтения или записи, иначе null */
  async readChanged() {
    const file = await this.handle.getFile();
    if (file.lastModified === this.modified) return null;
    const project = await extractImage(parseProject(await file.text()));
    this.modified = file.lastModified;
    return project;
  }
  async write(project) {
    const stream = await this.handle.createWritable();
    await stream.write(JSON.stringify(await embedImage(project), null, 2));
    await stream.close();
    this.modified = (await this.handle.getFile()).lastModified;
  }
}
