/** Дополненная реальность: готовит модель, открывает её в комнате и превращает обмер камерой в помещение. */
import { arDialog, arHud } from "../components/dialogs/ar-dialog.js";
import { $ } from "../core/dom.js";
import { render } from "../core/html.js";
import { itemName } from "../data/catalog.js";
import { downloadBlob } from "../services/download.js";
import { roomFromContour } from "../services/scan.js";
import { onLidar, shellInfo, startLidar } from "../services/shell.js";

const FILE = "ar/model.usdz";

export class Ar {
  constructor(studio) {
    this.studio = studio;
    this.state = { what: "flat", scale: "0.04" };
    $("arHud").addEventListener("click", ({ target }) => {
      const { act } = target.closest("[data-act]")?.dataset ?? {};
      if (act) this.session?.act(act);
    });
    onLidar(({ json, error }) => {
      if (json) studio.files.importText(json, "Скан квартиры.json");
      else studio.notify(`Скан не получен: ${error ?? "приложение не передало данные"}`);
    });
  }
  async open() {
    const { studio } = this;
    const { selected, selection } = studio.store;
    this.item = selection?.kind === "object" ? selected : null;
    this.state = { what: this.item ? "item" : "flat", scale: this.state.scale };
    const webxr = Boolean(await navigator.xr?.isSessionSupported("immersive-ar").catch(() => false));
    const quickLook = document.createElement("a").relList?.supports?.("ar") ?? false;
    this.window = arDialog({
      item: this.item && itemName(this.item),
      support: { quickLook, webxr, shell: shellInfo() },
      state: () => this.state,
      set: (patch) => this.#set({ ...patch, ready: null, error: null }),
      prepare: () => this.#prepare(),
      save: () => downloadBlob(this.state.what === "item" ? "atelier-predmet.usdz" : "atelier-kvartira.usdz", this.blob),
      place: () => this.#start(this.model.group),
      measure: () => this.#start(null),
      lidar: () => {
        studio.dialog.close();
        startLidar();
      },
      pick: () => {
        studio.dialog.close();
        $("fileInput").click();
      },
    });
    studio.dialog.open({ ...this.window, onClose: () => (this.window = null) });
  }
  #set(patch) {
    Object.assign(this.state, patch);
    if (this.window) this.studio.dialog.update(this.window.refresh());
  }
  async #prepare() {
    const { studio, state } = this;
    this.#set({ busy: true, error: null });
    try {
      await studio.progress.run("Готовлю модель для AR", async (step) => {
        const engine = await studio.sceneHost.whole(step);
        if (!engine) throw new Error("модель собирает видеокарта, а она на этом устройстве недоступна");
        const { arModel, usdz } = await import("../components/scene/scene-module.js");
        await step(0.78, "Упрощаю сетки");
        this.model?.dispose();
        this.model = arModel(engine, state.what === "item" ? this.item.id : null, state.what === "item" ? 1 : Number(state.scale));
        await step(0.88, "Упаковываю файл");
        this.blob = await usdz(this.model.group);
      });
      this.#set({ busy: false, ready: { href: await this.#address(this.blob), size: this.model.size, triangles: this.model.triangles, bytes: this.blob.size } });
    } catch (error) {
      this.#set({ busy: false, error: `Не получилось подготовить модель: ${error.message}` });
    }
  }
  /** Safari капризен к адресам blob:, поэтому файл по возможности отдаёт кэш приложения по обычному адресу. */
  async #address(blob) {
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
    if (navigator.serviceWorker?.controller) {
      const name = (await caches.keys()).findLast((key) => key.startsWith("atelier8-"));
      if (name) {
        const address = new URL(FILE, document.baseURI).href;
        await (await caches.open(name)).put(address, new Response(blob, { headers: { "Content-Type": blob.type } }));
        return `${address}?${Date.now()}`;
      }
    }
    return (this.url = URL.createObjectURL(blob));
  }
  async #start(model) {
    const { studio } = this;
    const hud = $("arHud");
    const { ArSession } = await import("../components/scene/scene-module.js");
    this.session = new ArSession({
      overlay: hud, model,
      onChange: (state) => render(hud, arHud(state)),
      onEnd: (points) => {
        hud.hidden = true;
        this.session = null;
        if (!model && points.length >= 3) this.#addRoom(points);
      },
    });
    hud.hidden = false;
    try {
      await this.session.start();
      studio.dialog.close();
    } catch (error) {
      hud.hidden = true;
      this.session = null;
      this.#set({ error: `Камера не открылась: ${error.message}` });
    }
  }
  #addRoom(points) {
    const { studio } = this;
    let room;
    const { error } = studio.edits.commit((project) => {
      room = roomFromContour(points, project);
      project.rooms.push(room);
    });
    if (error) {
      studio.notify(`Обмер не сохранён: ${error}`);
      return;
    }
    studio.select({ kind: "room", id: room.id });
    studio.fitViews();
    studio.notify("Помещение добавлено рядом с планом. Проверьте размеры рулеткой");
  }
}
