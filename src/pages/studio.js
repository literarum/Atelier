/** Экран редактора: создаёт компоненты, связывает их с состоянием и выполняет действия пользователя. */
import { CATALOG_MAP, DOOR_PRESETS, TOOLS } from "../core/constants.js";
import { $ } from "../core/dom.js";
import { html } from "../core/html.js";
import { fmt, round } from "../core/utils.js";
import { boundaryDialog, calibrationDialog, measurementDialog, openingDialog, roomDialog } from "../components/dialogs/form-dialogs.js";
import { diagnosticsDialog, dossierDialog, helpDialog, referenceDialog, scheduleDialog } from "../components/dialogs/info-dialogs.js";
import { Dialog } from "../components/dialog.js";
import { Inspector } from "../components/inspector/inspector.js";
import { describeSelection } from "../components/inspector/panels.js";
import { Library } from "../components/library/library.js";
import { Panels } from "../components/panels.js";
import { PlanView } from "../components/plan/plan-view.js";
import { SceneView } from "../components/scene/scene-view.js";
import { Toast } from "../components/toast.js";
import { diagnose } from "../services/diagnostics.js";
import { applyField, createRoom, duplicateObject, itemOf, placeFromCatalog, removeItem } from "../services/editing.js";
import { applyDoorPreset, checkOpening, markEstimated, withId } from "../services/openings.js";
import { ProjectStorage } from "../services/storage.js";
import { wallsOf } from "../services/walls.js";
import { Autosave, SAVE_STATUS } from "../state/autosave.js";
import { Store } from "../state/store.js";
import { ProjectFiles } from "./project-files.js";
import { connectShortcuts } from "./shortcuts.js";

const COMPACT = matchMedia("(max-width: 699px), (max-width: 899px) and (max-height: 599px)");
const ROOM_CONFLICTS = new Set(["Комнаты пересекаются", "Некорректные или пересекающиеся проёмы"]);

export class Studio {
  constructor() {
    this.storage = new ProjectStorage();
    this.store = new Store(this.storage.load());
    this.toast = new Toast($("toast"));
    this.dialog = new Dialog();
    this.panels = new Panels();
    this.files = new ProjectFiles(this);
    this.#createViews();
    this.library = new Library(this.store, {
      addObject: (type) => this.addObject(type),
      setSetting: (key, value) => this.setSetting(key, value),
    });
    this.inspector = new Inspector(this.store, {
      changeField: (field, value) => this.changeField(field, value),
      changeControl: (name, value) => this.changeControl(name, value),
      run: (action, options) => this.run(action, options),
    });
    this.autosave = new Autosave(this.store, this.storage, (status) => this.#showSaveStatus(status));
    this.store.subscribe((reason) => this.#onStoreChange(reason));
    this.#connectPage();
    connectShortcuts(this);
    this.setTool("select");
    this.setView(COMPACT.matches ? "plan" : "split");
    this.#syncPage();
    document.querySelector('[data-command="restoreLegacy"]').hidden = !this.storage.legacy();
  }

  #createViews() {
    this.plan = new PlanView($("planCanvas"), this.store, {
      select: (selection, options) => this.select(selection, options),
      createRoom: (rect) => this.#add("room", "rooms", createRoom(rect)),
      addMeasurement: (line) => this.addMeasurement(line),
      placeOpening: (candidate) => this.placeOpening(candidate),
      nudge: (direction, multiplier) => this.nudge(direction, multiplier),
      notify: (text) => this.notify(text),
      onView: (change) => this.#showPlanView(change),
    });
    this.scene = new SceneView($("sceneCanvas"), this.store, {
      select: (selection) => this.select(selection),
      onStatus: (text) => {
        $("sceneStatus").textContent = text;
        $("sceneStatus").hidden = !text;
      },
    });
  }

  #connectPage() {
    const actions = {
      undo: () => this.undo(),
      redo: () => this.redo(),
      import: () => $("fileInput").click(),
      exportJson: () => this.files.exportJson(),
      restoreReference: () => this.files.restoreReference(),
      restoreLegacy: () => this.files.restoreLegacy(),
      downloadRecovery: () => this.files.downloadRecovery(),
      reset: () => this.files.reset(),
      reference: () => this.dialog.open(referenceDialog()),
      dossier: () => this.dialog.open(dossierDialog()),
      help: () => this.dialog.open(helpDialog()),
      toggleReference: () => this.setSetting("reference", !this.store.data.settings.reference),
      toggleCutaway: () => this.setSetting("cutaway", !this.store.data.settings.cutaway),
      planZoomIn: () => this.plan.zoom(1.25),
      planZoomOut: () => this.plan.zoom(1 / 1.25),
      planFit: () => this.plan.fit(),
      sceneZoomIn: () => this.scene.zoom(1 / 1.2),
      sceneZoomOut: () => this.scene.zoom(1.2),
      sceneFit: () => this.scene.fit(),
    };
    document.addEventListener("click", ({ target }) => {
      const { command, view, tool } = target.closest("[data-command], [data-view], [data-tool]:not(canvas)")?.dataset ?? {};
      if (command) actions[command]();
      else if (view) this.setView(view);
      else if (tool) this.setTool(tool);
    });
    $("fileInput").addEventListener("change", ({ target }) => {
      this.files.importFile(target.files[0]);
      target.value = "";
    });
    const resize = new ResizeObserver(() => {
      this.plan.resize();
      this.scene.resize();
    });
    resize.observe($("planCanvas"));
    resize.observe($("sceneCanvas"));
    document.addEventListener("visibilitychange", () => this.#offerForeignChange());
    addEventListener("focus", () => this.#offerForeignChange());
    // Подписи на холсте рисуются системным шрифтом, пока не загрузится Inter.
    document.fonts?.ready.then(() => this.plan.requestDraw());
  }

  // --- обновление экрана --------------------------------------------------

  #onStoreChange(reason) {
    this.plan.requestDraw();
    this.scene.invalidate();
    if (reason === "preview") return;
    this.inspector.update();
    if (reason === "commit") this.#syncPage();
  }

  #syncPage() {
    const { data, history } = this.store;
    this.library.update();
    const title = data.meta?.title || "Без названия";
    $("projectTitle").textContent = title;
    $("projectAddress").textContent = data.meta?.address ?? "";
    for (const button of document.querySelectorAll('[data-command="undo"]')) button.disabled = !history.canUndo;
    for (const button of document.querySelectorAll('[data-command="redo"]')) button.disabled = !history.canRedo;
    document.querySelector('[data-command="toggleReference"]').setAttribute("aria-pressed", data.settings.reference);
    document.querySelector('[data-command="toggleCutaway"]').setAttribute("aria-pressed", data.settings.cutaway);
  }

  #showSaveStatus(status) {
    $("saveStatus").textContent = SAVE_STATUS[status];
    $("saveStatus").dataset.status = status;
    document.querySelector('[data-command="downloadRecovery"]').hidden = !this.storage.recovery();
    if (status === "damaged") this.notify("Сохранение повреждено. Его копию можно скачать на вкладке «Проект».");
  }

  #showPlanView({ scale, pointer }) {
    if (scale) $("planScale").textContent = `1 м = ${Math.round(scale)} px`;
    if (pointer !== undefined) $("planPointer").textContent = pointer ? `X ${fmt(pointer.x)} · Y ${fmt(pointer.y)}` : "";
  }

  notify(text) {
    this.toast.show(text);
  }

  #offerForeignChange() {
    if (document.hidden || !this.autosave.foreignChange || this.dialog.isOpen) return;
    this.autosave.foreignChange = false;
    this.files.loadForeignChange();
  }

  // --- режимы -------------------------------------------------------------

  setTool(tool) {
    this.tool = tool;
    this.plan.setTool(tool);
    if (this.view === "scene" && tool !== "select") this.setView(COMPACT.matches ? "plan" : "split");
    for (const button of document.querySelectorAll(".tool")) button.setAttribute("aria-pressed", button.dataset.tool === tool);
    $("toolHint").textContent = TOOLS[tool].hint;
    $("toolHint").hidden = !TOOLS[tool].hint;
  }
  setView(view) {
    this.view = view;
    $("stage").dataset.layout = view;
    for (const button of document.querySelectorAll(".segment [data-view]")) button.setAttribute("aria-pressed", button.dataset.view === view);
  }
  fitViews() {
    this.plan.fit();
    this.scene.fit();
  }
  setSetting(key, value) {
    this.#commit((project) => void (project.settings[key] = value));
  }

  // --- выделение ----------------------------------------------------------

  /** quiet — выделение началом перетаскивания: панель не должна закрыть предмет под пальцем. */
  select(selection, { quiet = false, exact = false } = {}) {
    this.store.select(selection, { exact });
    const { selected } = this.store;
    const { title, description } = describeSelection(this.store.selection, selected);
    $("liveRegion").textContent = selected ? `Выбрано: ${title}. ${description}` : "Выделение снято";
    if (!selected || quiet) return;
    this.panels.open("inspector");
    this.plan.reveal(this.panels.coveredBy(this.plan.canvas));
  }
  escape() {
    if (this.plan.cancelDraft()) return;
    if (this.panels.closeAll()) return;
    if (this.tool !== "select") this.setTool("select");
    else if (this.store.selection) this.select(null);
  }

  // --- правки -------------------------------------------------------------

  #commit(change, options) {
    const result = this.store.commit(change, options);
    if (result.error) this.notify(result.error);
    return result.changed;
  }
  #add(kind, collection, item) {
    const added = this.#commit((project) => void project[collection].push(item));
    if (added) {
      this.setTool("select");
      this.select({ kind, id: item.id });
    }
    return added;
  }

  addObject(type) {
    const { data, selection, selected } = this.store;
    const placed = placeFromCatalog(data, type, selection?.kind === "room" ? selected : null);
    const { name } = CATALOG_MAP.get(type);
    if (!data.rooms.length) this.notify("Сначала создайте помещение");
    else if (!placed) this.notify(`Для предмета «${name}» нет свободного места`);
    else if (this.#add("object", "objects", placed.object)) this.notify(`${name}: добавлено в помещение «${placed.room.name}»`);
  }
  placeOpening({ opening, error }) {
    if (!opening) this.notify(error);
    else this.#add("opening", "openings", withId(opening));
  }
  addMeasurement(line) {
    if (Math.hypot(line.x2 - line.x1, line.y2 - line.y1) < 0.01) this.notify("Отметьте две разные точки");
    else this.#add("annotation", "annotations", withId(line));
  }

  /** Сдвиг выделенного стрелками. @returns {boolean} false, если двигать нечего */
  nudge([dx, dy], multiplier) {
    const { selection, selected, data } = this.store;
    if (selection?.kind !== "object" && selection?.kind !== "opening") return false;
    if (selected.locked) {
      this.notify("Предмет закреплён");
      return true;
    }
    const step = data.settings.grid * multiplier;
    const mergeKey = `nudge:${selection.id}`;
    if (selection.kind === "object") {
      this.#commit((project) => {
        const item = itemOf(project, selection);
        item.x = round(item.x + dx * step);
        item.y = round(item.y + dy * step);
      }, { mergeKey });
      return true;
    }
    const at = round(selected.at + (selected.axis === "h" ? dx : dy) * step);
    if (at !== selected.at && !checkOpening({ ...selected, at }, wallsOf(data.rooms), data.openings)) {
      this.#commit((project) => {
        const item = itemOf(project, selection);
        item.at = at;
        markEstimated(item);
      }, { mergeKey });
    }
    return true;
  }

  changeField(field, value) {
    const { selection } = this.store;
    const { error } = this.store.commit((project) => applyField(project, selection, field, value));
    if (!error) return;
    const isRoomGeometry = selection?.kind === "room" && ROOM_CONFLICTS.has(error);
    this.notify(isRoomGeometry ? "Помещение задело бы соседнее или потеряло проём. Используйте «Сдвинуть общую границу»." : error);
  }
  changeControl(name, value) {
    const { selection } = this.store;
    const controls = {
      locked: (item) => (item.locked = value),
      flip: (item) => {
        item.flip = value;
        markEstimated(item);
      },
      hinge: (item) => {
        item.hinge = value;
        markEstimated(item);
      },
      measured: (item) => {
        markEstimated(item);
        if (value) Object.assign(item, { confidence: "measured", measurementDate: new Date().toISOString() });
      },
      doorPreset: (item, project) => {
        const preset = DOOR_PRESETS.find((p) => p.id === value);
        if (preset) applyDoorPreset(item, preset, project.rooms);
      },
    };
    this.#commit((project) => void controls[name](itemOf(project, selection), project));
  }

  run(action, options = {}) {
    const { data, selection, selected } = this.store;
    const apply = (change, next = null) => this.#applyDialog(change, next);
    const actions = {
      select: () => this.select({ kind: options.kind, id: options.id }, { exact: Boolean(options.exact) }),
      clearSelection: () => this.select(null),
      color: () => this.changeField("color", options.color),
      remove: () => this.removeSelection(),
      duplicate: () => this.duplicate(),
      rotate: () => this.changeField("rotation", selected.rotation + 90),
      diagnose: () => this.dialog.open(diagnosticsDialog(diagnose(data))),
      openingSchedule: () => this.dialog.open(scheduleDialog(data.openings)),
      exportCsv: () => this.files.exportCsv(),
      exportPlan: () => this.files.exportImage("plan"),
      exportScene: () => this.files.exportImage("scene"),
      addRoom: () => this.dialog.open(roomDialog(data, apply)),
      addOpening: () => this.#withRooms(() => this.dialog.open(openingDialog(data, apply))),
      addMeasurement: () => this.dialog.open(measurementDialog(apply)),
      calibrate: () => this.#withRooms(() => this.dialog.open(calibrationDialog(data, apply))),
      boundary: () => this.#withRooms(() => this.dialog.open(boundaryDialog(data, (change) => apply(change, selection)))),
    };
    actions[action]?.();
  }
  #withRooms(action) {
    if (this.store.data.rooms.length) action();
    else this.notify("Сначала создайте помещение");
  }
  /** @returns {string | undefined} текст ошибки для формы */
  #applyDialog(change, selection) {
    const { error, changed } = this.store.commit(change);
    if (error) return error;
    if (changed) {
      this.select(selection);
      this.fitViews();
    }
    return undefined;
  }

  duplicate() {
    const copy = duplicateObject(this.store.data, this.store.selected);
    if (!copy) this.notify("Рядом нет свободного места для копии");
    else this.#add("object", "objects", copy);
  }

  removeSelection() {
    const { selection, selected } = this.store;
    if (!selected) return;
    const remove = () => {
      this.#commit((project) => removeItem(project, selection));
      this.select(null);
    };
    if (selection.kind !== "room") {
      // Удаление одного элемента обратимо, поэтому лишний вопрос не нужен.
      const { title } = describeSelection(selection, selected);
      remove();
      this.notify(`${title}: удалено. Вернуть можно кнопкой «Отменить».`);
      return;
    }
    this.dialog.open({
      title: `Удалить «${selected.name}»?`,
      body: html`<p>Вместе с помещением уйдут все его части, мебель внутри и проёмы, оставшиеся без стены. Действие можно отменить.</p>`,
      action: "Удалить",
      danger: true,
      onConfirm: remove,
    });
  }

  undo() {
    if (this.store.undo()) this.notify("Действие отменено");
  }
  redo() {
    if (this.store.redo()) this.notify("Действие повторено");
  }
}
