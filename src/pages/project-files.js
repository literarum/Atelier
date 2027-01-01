/** Обмен проектом с внешним миром: импорт, экспорт, восстановление. */
import { LIMITS } from "../core/constants.js";
import { canvasBlob } from "../core/dom.js";
import { html } from "../core/html.js";
import { deep, fmt } from "../core/utils.js";
import { drawSheet, svgSheet } from "../components/plan/print-sheet.js";
import { INITIAL } from "../data/initial-project.js";
import { TEMPLATES } from "../data/templates.js";
import { downloadBlob, downloadText, readText } from "../services/download.js";
import { dxfFile } from "../services/drawing.js";
import { clearProject, isBlank } from "../services/editing.js";
import { imagePdf, sheetImage } from "../services/pdf.js";
import { estimateCsv, networkCsv, scheduleCsv } from "../services/schedule.js";
import { parseScan, projectFromScan } from "../services/scan.js";
import { embedImage, extractImage } from "../services/underlay.js";
import { normalizeProject, parseProject } from "../services/validation.js";

const IMPORTED = "Проект импортирован";

export class ProjectFiles {
  /** @param studio контроллер экрана */
  constructor(studio) {
    this.studio = studio;
  }
  get store() {
    return this.studio.store;
  }

  async exportJson() {
    const { committed } = this.store;
    const text = await this.studio.progress.run("Готовлю файл проекта", async (step) => {
      const full = await embedImage(committed);
      await step(0.6);
      return JSON.stringify(full, null, 2);
    });
    downloadText("atelier-project.json", text, "application/json;charset=utf-8");
    this.studio.projects.backup.saved(committed.meta.id);
    this.studio.notify("Проект скачан в JSON");
  }
  exportEstimate(result) {
    downloadText("atelier-materials.csv", estimateCsv(result), "text/csv;charset=utf-8");
    this.studio.notify("Расчёт скачан");
  }
  exportNetworks() {
    downloadText("atelier-networks.csv", networkCsv(this.store.data), "text/csv;charset=utf-8");
    this.studio.notify("Таблица сетей скачана");
  }
  async exportDxf() {
    const { committed } = this.store;
    if (!committed.rooms.length) {
      this.studio.notify("Сначала создайте помещение");
      return;
    }
    const text = await this.studio.progress.run("Черчу план", async (step) => {
      await step(0.2);
      return dxfFile(committed);
    });
    downloadText("atelier-plan.dxf", text, "application/dxf");
    this.studio.notify("План DXF скачан: единицы — миллиметры");
  }
  async exportSvg({ sheet, scale, pages }) {
    const { committed } = this.store;
    await this.studio.progress.run("Черчу план", async (step) => {
      for (const [index, page] of pages.entries()) {
        await step(index / pages.length, `Черчу лист ${index + 1} из ${pages.length}`);
        const name = pages.length > 1 ? `atelier-plan-${index + 1}.svg` : "atelier-plan.svg";
        downloadText(name, svgSheet(committed, { page, sheet, scale, number: index + 1, count: pages.length }), "image/svg+xml;charset=utf-8");
      }
    });
    this.studio.notify(`${pages.length > 1 ? `Скачано листов: ${pages.length}` : "План SVG скачан"}, масштаб 1:${scale}`);
  }
  async exportPdf({ sheet, scale, pages }) {
    const { committed } = this.store;
    const sheets = await this.studio.progress.run("Готовлю PDF", async (step) => {
      const ready = [];
      for (const [index, page] of pages.entries()) {
        await step(index / pages.length, `Черчу лист ${index + 1} из ${pages.length}`);
        const canvas = drawSheet(committed, { page, sheet, scale, number: index + 1, count: pages.length });
        ready.push(await sheetImage(canvas, sheet));
      }
      return ready;
    });
    downloadBlob("atelier-plan.pdf", new Blob([imagePdf(sheets, committed.meta.title || "План")], { type: "application/pdf" }));
    this.studio.notify(`PDF скачан: масштаб 1:${scale}`);
  }
  exportCsv() {
    downloadText("atelier-explication.csv", scheduleCsv(this.store.committed), "text/csv;charset=utf-8");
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
      if (kind === "scene") await studio.sceneHost.load();
      if (kind === "scene" && !studio.scene) throw new Error("3D недоступно");
      if (kind === "plan") studio.plan.draw();
      const blob = await studio.progress.run("Готовлю изображение", (step) => (kind === "plan" ? canvasBlob(studio.plan.canvas) : studio.scene.snapshot({ step })));
      downloadBlob(`atelier-${kind === "plan" ? "plan" : "3d"}.png`, blob);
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
      this.studio.notify("Файл больше 14 МБ — импорт отклонён");
      return;
    }
    try {
      const text = await this.studio.progress.run(`Читаю ${file.name}`, (step) => readText(file, (share) => step(share * 0.9)));
      await this.importText(text, file.name);
    } catch (error) {
      this.studio.notify(`Файл не прочитан: ${error.message}`);
    }
  }
  /** Текст проекта или скана; name — имя файла, из которого он взят. */
  async importText(text, name) {
    try {
      const scan = parseScan(text, name);
      if (scan) {
        this.#importScan(scan, name);
        return;
      }
      const project = await extractImage(parseProject(text));
      this.#replace(project, {
        title: "Заменить текущий проект?",
        text: "Импорт заменит текущую модель. Замену можно отменить до перезагрузки страницы.",
        action: "Заменить",
        done: IMPORTED,
      });
    } catch (error) {
      this.studio.notify(`Импорт отклонён: ${error.message}`);
    }
  }

  #importScan(scan, file) {
    const { project, report: r } = projectFromScan(TEMPLATES.find((t) => t.id === "blank").create(), scan, file.replace(/\.[^.]+$/, "").slice(0, 60) || "Скан квартиры");
    const lost = r.lostOpenings ? ` Не удалось поставить проёмов: ${r.lostOpenings}, добавьте их вручную.` : "";
    const open = r.openSides ? ` Не отснято сторон: ${r.openSides} — там стена проведена по границе пола, проверьте её на месте.` : "";
    const found = `Помещений: ${r.rooms}, ${fmt(r.area)} м² в чистоте. Дверей и окон: ${r.openings}, предметов: ${r.objects}${r.walls ? `, перегородок: ${r.walls}` : ""}.`;
    this.#replace(project, {
      title: "Открыть скан?",
      text: `${found}${lost}${open} Скан заменит текущую модель; замену можно отменить до перезагрузки страницы.`,
      action: "Открыть",
      done: "Скан открыт. Проверьте главные размеры рулеткой",
    });
  }

  restoreReference() {
    const { title, address = "" } = this.store.committed.meta;
    // Название и адрес человек задал сам: в коде приложения их нет.
    this.#replace(normalizeProject({ ...deep(INITIAL), meta: { ...INITIAL.meta, title, address } }), {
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
    const { studio } = this;
    const project = studio.storage.load();
    if (project.meta.id !== this.store.committed.meta.id) {
      // В другой вкладке открыли другой проект: кладём его на полку, чтобы автосохранение здесь его не стёрло.
      studio.storage.shelve(project);
      studio.autosave.schedule();
      studio.notify("В другой вкладке открыт другой проект. Он есть в списке «Мои проекты»");
      return;
    }
    this.#replace(project, {
      title: "Проект изменён в другой вкладке",
      text: "Загрузить ту версию? Иначе следующая правка здесь перезапишет её.",
      action: "Загрузить",
      done: "Загружена версия из другой вкладки",
    });
  }
  downloadRecovery() {
    const raw = this.studio.storage.recovery();
    if (raw) downloadText("atelier-recovery.json", raw, "application/json;charset=utf-8");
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
    const apply = () => {
      // Содержимое меняется, но в библиотеке это тот же проект.
      const { id, group } = this.store.committed.meta;
      const next = { ...project, meta: { ...project.meta, id, ...(group && { group }) } };
      const { error } = this.store.commit(() => next);
      if (error) return error;
      this.store.select(null);
      this.studio.fitViews();
      this.studio.notify(done);
      return undefined;
    };
    // Пустой проект заменять можно без вопроса: терять нечего. Замечания к скану человек прочесть должен.
    if (isBlank(this.store.committed) && done === IMPORTED) {
      const error = apply();
      if (error) this.studio.notify(error);
    } else this.studio.dialog.open({ title, body: html`<p>${text}</p>`, action, onConfirm: apply });
  }
}
