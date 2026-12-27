/** Свой чертёж под планом: загрузка, масштаб, положение. */
import { $ } from "../core/dom.js";
import { round } from "../core/utils.js";
import { underlayDialog, underlayScaleDialog } from "../components/dialogs/tool-dialogs.js";
import { bounds } from "../services/geometry.js";
import { calibrateUnderlay, createUnderlay, readImage, underlayData } from "../services/underlay.js";

export class UnderlayController {
  constructor(studio) {
    this.studio = studio;
    this.shownImage = null;
    $("imageInput").addEventListener("change", ({ target }) => {
      const [file] = target.files;
      target.value = "";
      if (file) this.upload(file);
    });
  }
  get underlay() {
    return this.studio.store.data.underlay;
  }

  open() {
    const { studio } = this;
    const close = (action) => () => {
      studio.dialog.close();
      action();
    };
    studio.dialog.open(underlayDialog(this.underlay, {
      upload: close(() => $("imageInput").click()),
      scale: close(() => this.#useTool("underlayScale")),
      move: close(() => this.#useTool("underlayMove")),
      rotate: () => this.#change({ rotation: (this.underlay.rotation + 90) % 360 }),
      opacity: (opacity) => this.#change({ opacity }),
      remove: close(() => studio.edits.commit((project) => {
        delete project.underlay;
        project.settings.reference = false;
      })),
    }));
  }
  #useTool(tool) {
    this.#show();
    this.studio.setTool(tool);
  }
  #show() {
    if (!this.studio.store.data.settings.reference) this.studio.setSetting("reference", true);
  }
  #change(patch) {
    this.studio.edits.commit((project) => void Object.assign(project.underlay, patch, { rotation: round(patch.rotation ?? project.underlay.rotation, 4) }));
  }

  async upload(file) {
    const { studio } = this;
    try {
      const image = await studio.progress.run("Готовлю чертёж", async (step) => {
        await step(0.3);
        return readImage(file);
      });
      const { rooms } = studio.store.data;
      studio.edits.commit((project) => {
        project.underlay = createUnderlay(image, rooms.length ? bounds(rooms) : null);
        project.settings.reference = true;
      });
      await this.load();
      studio.fitViews();
      this.open();
    } catch (error) {
      studio.notify(error.message);
    }
  }
  /** Подгружает изображение, если проект сослался на другое. */
  async load() {
    const { underlay } = this;
    const image = underlay?.image ?? null;
    if (image === this.shownImage && this.studio.plan.underlaySrc) return;
    this.shownImage = image;
    const data = underlay ? await underlayData(underlay) : null;
    if (this.shownImage !== image) return;
    this.studio.plan.underlaySrc = data ?? null;
    this.studio.plan.requestDraw();
  }

  /** Отрезок p–q на чертеже отмечен инструментом. */
  scale(p, q) {
    const { studio } = this;
    const drawn = Math.hypot(q[0] - p[0], q[1] - p[1]);
    studio.setTool("select");
    if (drawn < 0.05) {
      studio.notify("Точки слишком близко друг к другу");
      return;
    }
    studio.dialog.open(underlayScaleDialog(drawn, (actual, axis) => {
      const next = calibrateUnderlay(this.underlay, p, q, actual, axis);
      const { error } = studio.store.commit((project) => void (project.underlay = next));
      if (error) return error;
      studio.fitViews();
      studio.notify("Масштаб чертежа задан. Обводите комнаты");
      return undefined;
    }));
  }
}
