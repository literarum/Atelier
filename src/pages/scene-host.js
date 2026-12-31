/** Загружает 3D, когда оно впервые понадобилось: на телефоне это экономит трафик и время запуска. */
import { $ } from "../core/dom.js";
import { tourDialog } from "../components/dialogs/tour-dialog.js";
import { downloadBlob } from "../services/download.js";
import { tourOptions } from "../services/tour.js";
import { mainPart } from "../services/zones.js";

/** Если свет считается дольше, вид показывается как есть и уточняется на глазах. */
const REVEAL_MS = 14000;
const HINT_MS = 6500;
const STEPS = [[0.3, "Собираю мебель"], [0.62, "Готовлю материалы"], [0.97, "Рассчитываю свет"], [1, "Почти готово"]];

export class SceneHost {
  constructor(studio) {
    this.studio = studio;
    this.view = null;
    this.dark = false;
    this.loading = null;
    this.shown = false;
    this.frames = 0;
    document.querySelector(".scene-bar").addEventListener("click", ({ target }) => {
      const { angle } = target.closest("[data-angle]")?.dataset ?? {};
      if (!angle || !this.view) return;
      this.view.show(this.view.walking && angle === "walk" ? "corner" : angle);
      this.view.canvas.focus({ preventScroll: true });
    });
    const quality = $("qualitySelect");
    quality.value = studio.preferences.quality ?? "auto";
    quality.addEventListener("change", () => {
      studio.savePreference("quality", quality.value);
      this.shown = false;
      this.started = performance.now();
      this.view?.setQuality(quality.value);
    });
  }
  load() {
    this.loading ??= this.#create().catch((error) => {
      // Обрыв сети не должен навсегда оставить вид пустым: следующее открытие попробует снова.
      this.loading = null;
      this.#progress(1);
      this.#status(`3D не загрузилось: ${error.message}. План работает`);
    });
    return this.loading;
  }
  /** Ждёт, пока вся квартира собрана на видеокарте. @returns движок или null, если 3D работает без него */
  async whole(step) {
    if (!["split", "scene"].includes(this.studio.view)) this.studio.setView("scene");
    await this.load();
    const end = performance.now() + 60000;
    while (performance.now() < end) {
      const { engine } = this.view ?? {};
      // У запасного рендера без видеокарты сцены из сеток нет.
      if (!engine?.stage) return null;
      if (engine.stage.data === this.studio.store.data && !engine.stage.pending.length) {
        // Для макета нужны все стены, даже те, что вид убирает со стороны камеры, и открытый верх.
        engine.sync(this.studio.store.data, { cutSides: [], hidden: new Set(), walking: false, ceiling: false }, null);
        this.view.stale = true;
        return engine;
      }
      this.view.invalidate();
      await step?.(0.75 * Math.min(1, this.value ?? 0), "Собираю квартиру");
      await new Promise((done) => setTimeout(done, 60));
    }
    throw new Error("сборка заняла слишком много времени");
  }
  async #create() {
    this.#status("");
    this.started = performance.now();
    this.#progress(0);
    // Сначала — план: им можно пользоваться, пока готовится 3D.
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    const { LightPanel, SceneView } = await import("../components/scene/scene-module.js");
    const { studio } = this;
    this.view = new SceneView($("sceneCanvas"), studio.store, {
      select: (selection) => studio.select(selection),
      toggle: (id) => studio.toggleSelected(id),
      commit: (change, options) => studio.edits.commit(change, options),
      notify: (text) => studio.notify(text),
      announce: (text) => ($("liveRegion").textContent = text),
      onStatus: (text) => this.#status(text),
      onProgress: (value) => this.#progress(value),
      onWalk: (walking) => this.#onWalk(walking),
      useTool: (hit, at) => studio.repair.tapping && (studio.repair.use(hit, at), true),
      photo: () => this.photo(),
      saveWalk: (options) => studio.savePreference("walk", options),
      toggleLamps: () => studio.setSetting("lamps", !studio.store.data.settings.lamps),
    }, { quality: studio.preferences.quality, walk: studio.preferences.walk });
    // Первый кадр приходит раньше первого доклада о ходе сборки: рисовать недостроенную сцену незачем.
    this.view.covered = true;
    this.light = new LightPanel(studio.store, (key, value, final) => this.#changeLight(key, value, final));
    this.view.setDark(this.dark);
    this.view.resize();
  }
  #progress(value) {
    this.#boot(value);
    // Под экраном загрузки кадры не рисуются: всё время уходит на сборку.
    if (this.view) this.view.covered = this.studio.loader.active || (value < 1 && !this.shown);
    if (value === this.value) return;
    this.value = value;
    if (value >= 1 || performance.now() - this.started > REVEAL_MS) this.shown = true;
    const loader = $("sceneLoader").dataset;
    const state = value >= 1 ? (["busy", "done"].includes(loader.state) ? "done" : "ready") : this.shown ? "busy" : "loading";
    loader.state = state;
    $("sceneProgress").value = value;
    $("scenePercent").textContent = `${Math.round(value * 100)} %`;
    if (state === "loading") $("sceneLoaderText").textContent = value ? STEPS.find(([limit]) => value <= limit)[1] : "Загружаю 3D";
  }
  /** Общий экран загрузки: он ждёт полной готовности, а не первого кадра. */
  #boot(value) {
    const { loader } = this.studio;
    if (!loader.active) return;
    this.frames += 1;
    const [from, to] = this.opening ? [0, 1] : [0.45, 1];
    if (value < 1) loader.set(from + (to - from) * value, value ? STEPS.find(([limit]) => value <= limit)[1] : "Загружаю 3D");
    // Первый кадр после смены проекта ещё не знает о новой мебели.
    else if (this.frames > 2 || !this.view) loader.finish();
    else this.view.requestRender?.();
  }
  prepare(text) {
    this.opening = true;
    this.frames = 0;
    this.studio.loader.start(text);
    this.view.invalidate();
  }
  #onWalk(walking) {
    document.querySelector('[data-angle="walk"]').setAttribute("aria-pressed", walking);
    clearTimeout(this.hint);
    this.#status("");
    if (!walking || this.studio.preferences.walked) return;
    const touch = matchMedia("(pointer: coarse)").matches;
    this.#status(touch ? "Джойстик — идти, протягивание — осматриваться" : "W A S D — идти, протягивание — осматриваться, E — открыть");
    this.hint = setTimeout(() => this.#status(""), HINT_MS);
    this.studio.savePreference("walked", true);
  }
  /** Автообзор: настройки, затем проход по квартире на весь вид. */
  async tour() {
    const { studio } = this;
    const rooms = studio.store.data.rooms.filter((r, i, all) => mainPart(all, r) === r);
    if (!rooms.length) {
      studio.notify("Сначала создайте помещение");
      return;
    }
    if (!["split", "scene"].includes(studio.view)) studio.setView("scene");
    await this.load();
    studio.dialog.open(tourDialog({
      options: tourOptions(studio.preferences.tour), rooms,
      estimate: (options) => {
        const { seconds, stops, missed } = this.view.walk.planTour(options);
        return { seconds, missed, stops: stops.length };
      },
      start: (options) => {
        studio.savePreference("tour", options);
        studio.setView("scene");
        studio.panels.closeAll();
        if (!this.view.walking) this.view.show("walk");
        this.view.walk.startTour(options);
      },
    }));
  }
  /** Чистовой снимок с того места, где стоит человек. */
  async photo() {
    if (this.shooting || !this.view) return;
    this.shooting = true;
    try {
      const blob = await this.studio.progress.run("Готовлю снимок", (step) => this.view.snapshot({ large: true, step }));
      downloadBlob("atelier-photo.png", blob);
      this.studio.notify("Снимок скачан");
    } catch (error) {
      this.studio.notify(`Снимок не получился: ${error.message}`);
    } finally {
      this.shooting = false;
    }
  }
  #changeLight(key, value, final) {
    const { store } = this.studio;
    if (final) {
      if (store.previewBase) store.finishPreview();
      // «Солнце» остаётся в файле ради прежних версий приложения.
      else if (key === "sky") this.studio.edits.commit((project) => void Object.assign(project.settings, { sky: value, sun: value === "clear" }));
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
