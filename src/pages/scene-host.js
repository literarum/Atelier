/** Загружает 3D, когда оно впервые понадобилось: на телефоне это экономит трафик и время запуска. */
import { $ } from "../core/dom.js";

export class SceneHost {
  constructor(studio) {
    this.studio = studio;
    this.view = null;
    this.dark = false;
    this.loading = null;
    document.querySelector(".scene-bar").addEventListener("click", ({ target }) => {
      const { angle } = target.closest("[data-angle]")?.dataset ?? {};
      if (!angle || !this.view) return;
      this.view.show(this.view.walking && angle === "walk" ? "corner" : angle);
      this.view.canvas.focus({ preventScroll: true });
    });
  }
  load() {
    this.loading ??= this.#create().catch((error) => {
      // Обрыв сети не должен навсегда оставить вид пустым: следующее открытие попробует снова.
      this.loading = null;
      this.#status(`3D не загрузилось: ${error.message}. План работает`);
    });
    return this.loading;
  }
  async #create() {
    this.#status("Загружается 3D…");
    const { LightPanel, SceneView } = await import("../components/scene/scene-module.js");
    const { studio } = this;
    this.#status("");
    this.view = new SceneView($("sceneCanvas"), studio.store, {
      select: (selection) => studio.select(selection),
      onStatus: (text) => this.#status(text),
      onWalk: (walking) => document.querySelector('[data-angle="walk"]').setAttribute("aria-pressed", walking),
    });
    this.light = new LightPanel(studio.store, (key, value, final) => this.#changeLight(key, value, final));
    this.view.setDark(this.dark);
    this.view.resize();
  }
  #changeLight(key, value, final) {
    const { store } = this.studio;
    if (final) {
      if (store.previewBase) store.finishPreview();
      else this.studio.setSetting(key, value);
      return;
    }
    store.previewProject({ ...store.data, settings: { ...store.data.settings, [key]: value } });
    this.light.update();
  }
  #status(text) {
    $("sceneStatus").textContent = text;
    $("sceneStatus").hidden = !text;
  }

  update() {
    this.view?.invalidate();
    this.light?.update();
  }
  resize() {
    this.view?.resize();
  }
  setDark(dark) {
    this.dark = dark;
    this.view?.setDark(dark);
  }
}
