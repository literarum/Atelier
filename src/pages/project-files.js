/** Обмен проектом с внешним миром: импорт, экспорт, восстановление. */
import { LIMITS } from "../core/constants.js";
import { canvasBlob } from "../core/dom.js";
import { html } from "../core/html.js";
import { deep } from "../core/utils.js";
import { INITIAL } from "../data/initial-project.js";
import { downloadBlob, downloadText } from "../services/download.js";
import { clearProject } from "../services/editing.js";
import { scheduleCsv } from "../services/schedule.js";
import { normalizeProject, parseProject } from "../services/validation.js";

export class ProjectFiles {
  /** @param studio контроллер экрана */
  constructor(studio) {
    this.studio = studio;
  }
  get store() {
    return this.studio.store;
  }

  exportJson() {
    downloadText("atelier8-project.json", JSON.stringify(this.store.committed, null, 2), "application/json;charset=utf-8");
    this.studio.notify("Проект скачан в JSON");
  }
  exportCsv() {
    downloadText("atelier8-explication.csv", scheduleCsv(this.store.committed), "text/csv;charset=utf-8");
    this.studio.notify("Экспликация скачана");
  }

  /** Скрытый вид на время снимка показывается, затем возвращается прежняя раскладка. */
  async exportImage(kind) {
    const { studio } = this;
    const previous = studio.view;
    const needed = kind === "plan" ? "plan" : "scene";
    const hidden = previous !== "split" && previous !== needed;
    try {
      if (hidden) {
        studio.setView(needed);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
      if (kind === "plan") studio.plan.draw();
      const blob = await (kind === "plan" ? canvasBlob(studio.plan.canvas) : studio.scene.snapshot());
      downloadBlob(`atelier8-${kind === "plan" ? "plan" : "3d"}.png`, blob);
      studio.notify("Изображение скачано");
    } catch (error) {
      studio.notify(`Не удалось сохранить изображение: ${error.message}`);
    } finally {
      if (hidden) studio.setView(previous);
    }
  }

  async importFile(file) {
    if (!file) return;
    if (file.size > LIMITS.importBytes) {
      this.studio.notify("Файл больше 2 МБ — импорт отклонён");
      return;
    }
    try {
      const project = parseProject(await file.text());
      this.#replace(project, {
        title: "Заменить текущий проект?",
        text: "Импорт заменит текущую модель. Замену можно отменить до перезагрузки страницы.",
        action: "Заменить",
        done: "Проект импортирован",
      });
    } catch (error) {
      this.studio.notify(`Импорт отклонён: ${error.message}`);
    }
  }

  restoreReference() {
    this.#replace(normalizeProject(deep(INITIAL)), {
      title: "Вернуть исходный план?",
      text: "Текущая модель заменится реконструкцией с чертежа. Замену можно отменить до перезагрузки страницы.",
      action: "Вернуть",
      done: "Исходный план восстановлен",
    });
  }
  restoreLegacy() {
    const project = this.studio.storage.legacy();
    if (!project) {
      this.studio.notify("Прежний проект недоступен или повреждён");
      return;
    }
    this.#replace(project, {
      title: "Открыть прежний проект?",
      text: "Проект из предыдущей версии приложения заменит текущий. Старое сохранение останется на месте.",
      action: "Открыть",
      done: "Прежний проект открыт",
    });
  }
  loadForeignChange() {
    const project = this.studio.storage.load();
    this.#replace(project, {
      title: "Проект изменён в другой вкладке",
      text: "Загрузить ту версию? Иначе следующая правка здесь перезапишет её.",
      action: "Загрузить",
      done: "Загружена версия из другой вкладки",
    });
  }
  downloadRecovery() {
    const raw = this.studio.storage.recovery();
    if (raw) downloadText("atelier8-recovery.json", raw, "application/json;charset=utf-8");
  }
  reset() {
    this.studio.dialog.open({
      title: "Очистить проект?",
      body: html`<p>Помещения, мебель, проёмы и размеры будут удалены. Действие можно отменить до перезагрузки страницы.</p>`,
      action: "Очистить",
      danger: true,
      onConfirm: () => {
        this.store.commit(clearProject);
        this.studio.fitViews();
      },
    });
  }

  #replace(project, { title, text, action, done }) {
    this.studio.dialog.open({
      title,
      body: html`<p>${text}</p>`,
      action,
      onConfirm: () => {
        const { error } = this.store.commit(() => project);
        if (error) return error;
        this.store.select(null);
        this.studio.fitViews();
        this.studio.notify(done);
        return undefined;
      },
    });
  }
}
