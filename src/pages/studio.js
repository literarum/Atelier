/** Экран редактора: создаёт компоненты, связывает их с состоянием и переключает режимы. */
import { Ar } from "./ar.js";
import { HIDDEN_TOOLS, OPENING_STYLES, STORAGE_KEYS, TOOLS } from "../core/constants.js";
import { $ } from "../core/dom.js";
import { fmt } from "../core/utils.js";
import { Dialog } from "../components/dialog.js";
import { Inspector } from "../components/inspector/inspector.js";
import { describeSelection } from "../components/inspector/panels.js";
import { Library } from "../components/library/library.js";
import { Panels } from "../components/panels.js";
import { Progress } from "../components/progress.js";
import { DARK, LIGHT } from "../components/plan/plan-palette.js";
import { PlanView } from "../components/plan/plan-view.js";
import { ToolMenu } from "../components/plan/tool-menu.js";
import { ToolOptions } from "../components/plan/tool-options.js";
import { Loader } from "../components/loader.js";
import { watchMotion } from "../components/motion.js";
import { SelectMenu } from "../components/select.js";
import { Theme } from "../components/theme.js";
import { Toast } from "../components/toast.js";
import { CATALOG_MAP } from "../data/catalog.js";
import { hasReference } from "../data/reference-image.js";
import { STRUCTURES } from "../data/structures.js";
import { SURFACE_MAP } from "../data/surfaces.js";
import { POINT_KINDS } from "../data/utilities.js";
import { isBlank } from "../services/editing.js";
import { ProjectStorage } from "../services/storage.js";
import { Autosave, SAVE_STATUS } from "../state/autosave.js";
import { Shelf } from "../state/shelf.js";
import { Store } from "../state/store.js";
import { Collaboration } from "./collaboration.js";
import { Commands } from "./commands.js";
import { Edits } from "./edits.js";
import { Finance } from "./finance.js";
import { Updates } from "./offline.js";
import { ProjectFiles } from "./project-files.js";
import { Projects } from "./projects.js";
import { Repair } from "./repair.js";
import { SceneHost } from "./scene-host.js";
import { connectShortcuts } from "./shortcuts.js";
import { UnderlayController } from "./underlay-controller.js";

const COMPACT = matchMedia("(max-width: 699px), (max-width: 999px) and (max-height: 599px)");
const TOUCH = matchMedia("(pointer: coarse)");

export class Studio {
  constructor() {
    this.loader = new Loader();
    this.storage = new ProjectStorage();
    this.preferences = this.storage.readJson(STORAGE_KEYS.preferences, {});
    this.store = new Store(this.storage.load());
    this.toast = new Toast($("toast"));
    this.progress = new Progress();
    this.dialog = new Dialog();
    /** Мастерская столешницы открывается поверх мастерской мебели, а выбор материала — поверх обеих. */
    this.bench = new Dialog("bench");
    this.picker = new Dialog("picker");
    /** «Обновления» открываются поверх любого окна и не трогают его правок. */
    this.news = new Dialog("news");
    this.surfaces = new Shelf(this.preferences.surfaces, (id) => SURFACE_MAP.has(id), (value) => this.savePreference("surfaces", value));
    this.panels = new Panels();
    this.edits = new Edits(this);
    this.files = new ProjectFiles(this);
    this.projects = new Projects(this);
    this.finance = new Finance(this);
    this.commands = new Commands(this);
    this.#createViews();
    this.underlay = new UnderlayController(this);
    this.collaboration = new Collaboration(this);
    this.#createPanels();
    this.autosave = new Autosave(this.store, this.storage, (status) => this.#showSaveStatus(status));
    this.store.subscribe((reason) => this.#onStoreChange(reason));
    this.theme = new Theme(this.preferences.theme, (dark) => this.#applyTheme(dark), (theme) => this.savePreference("theme", theme));
    this.#connectPage();
    connectShortcuts(this);
    this.setTool("select");
    this.setView(COMPACT.matches ? "plan" : "split");
    this.#syncPage();
    this.underlay.load();
    this.#welcome();
    this.updates = new Updates(this);
    this.loader.opened.then(() => this.updates.greet());
    this.menu = new SelectMenu();
    watchMotion();
    this.#showLoading();
  }
  /** На экране с 3D загрузка заканчивается готовым светом, без 3D — первым чертежом. */
  #showLoading() {
    this.loader.set(0.45, "Открываю проект");
    if (!["split", "scene"].includes(this.view) || isBlank(this.store.data)) document.fonts.ready.then(() => requestAnimationFrame(() => this.loader.finish()));
  }
  /** Открыт другой проект: мебель, материалы и свет готовятся заново. */
  prepare(title) {
    if (["split", "scene"].includes(this.view) && this.scene) this.sceneHost.prepare(`Открываю «${title}»`);
  }
  async #welcome() {
    if (this.collaboration.receiveLink()) return;
    const hasLink = await this.projects.receiveLink();
    if (hasLink || this.preferences.welcomed) return;
    await this.loader.opened;
    this.commands.run("onboarding");
  }

  #createViews() {
    const { edits } = this;
    this.plan = new PlanView($("planCanvas"), this.store, {
      select: (selection, options) => this.select(selection, options),
      selectMany: (ids, options) => this.selectMany(ids, options),
      toggleSelected: (id) => this.toggleSelected(id),
      createRoom: (rect) => edits.createRoom(rect),
      createPolygon: (points) => edits.createPolygon(points),
      createWall: (p, q) => edits.createWall(p, q),
      addMeasurement: (line) => edits.addMeasurement(line),
      placeOpening: (candidate) => edits.placeOpening(candidate),
      placeStructure: (object) => edits.placeStructure(object),
      placePoint: (candidate) => edits.placePoint(candidate),
      useTool: (hit, at) => (this.plan.tool === "comment" ? edits.placeComment(hit, at) : this.repair.use(hit, at)),
      insertVertex: (index, point) => edits.insertVertex(index, point),
      scaleUnderlay: (p, q) => this.underlay.scale(p, q),
      nudge: (direction, multiplier) => edits.nudge(direction, multiplier),
      notify: (text) => this.notify(text),
      onView: (change) => this.#showPlanView(change),
    });
    this.plan.variant = { door: OPENING_STYLES.door[0][0], window: OPENING_STYLES.window[0][0], point: POINT_KINDS[0].id, wall: "", paint: "walls", scale: true,
      ...Object.fromEntries(Object.entries(STRUCTURES).map(([tool, {
      variants }]) => [tool, variants[0][0]])) };
    this.sceneHost = new SceneHost(this);
  }
  /** Трёхмерный вид загружается, когда впервые понадобится; до этого — null. */
  get scene() {
    return this.sceneHost.view;
  }

  #createPanels() {
    this.toolMenu = new ToolMenu((tool) => (["demolish", "paint"].includes(tool) ? this.repair.pickTool(tool) : this.setTool(tool)));
    this.toolOptions = new ToolOptions({
      setTool: (tool) => this.setTool(tool),
      openSize: () => this.commands.run("size"),
      setVariant: (tool, value) => {
        this.plan.variant[tool] = value;
        this.#showToolOptions();
        this.repair.sync();
      },
      setMulti: () => {
        this.plan.multi = !this.plan.multi;
        this.#showToolOptions();
      },
      closePolygon: () => this.plan.closePolygon() || this.notify("Сначала отметьте углы"),
    });
    this.library = new Library(this.store, {
      addObject: (source) => this.edits.addObject(source),
      showGhost: (source, x, y) => {
        if (!this.panels.isDocked("library")) this.panels.close("library");
        return this.plan.showGhost(source, x, y);
      },
      dropObject: (accepted) => {
        const object = this.plan.takeGhost();
        if (accepted && object) this.edits.dropObject(object);
      },
      setSetting: (key, value) => this.setSetting(key, value),
      changeSettings: (change) => this.edits.commit((project) => void change(project.settings)),
      layerSets: () => this.preferences.layerSets ?? [],
      saveLayerSets: (list) => this.savePreference("layerSets", list),
      notify: (text) => this.notify(text),
      editCustom: (item) => this.commands.editCustomItem(item),
      follow: (action) => this.commands.follow(action),
      customItems: () => this.projects.customItems(),
      onTab: () => this.repair.sync(),
      workshop: (kind) => this.commands.workshops.create(kind),
    }, new Shelf(this.preferences.items, (id) => CATALOG_MAP.has(id), (value) => this.savePreference("items", value)));
    this.repair = new Repair(this);
    this.ar = new Ar(this);
    this.inspector = new Inspector(this.store, {
      changeField: (field, value) => this.edits.changeField(field, value),
      changeControl: (name, value) => this.edits.changeControl(name, value),
      run: (action, options) => this.commands.run(action, options),
    });
  }

  #connectPage() {
    document.addEventListener("click", ({ target }) => {
      const { command, view, tool } = target.closest("[data-command], [data-view], [data-tool]:not(canvas)")?.dataset ?? {};
      if (command) this.commands.run(command);
      else if (view) this.setView(view);
      else if (tool) this.setTool(tool);
    });
    // Сбой в кнопке без своей обработки не должен выглядеть так, будто ничего не произошло.
    addEventListener("unhandledrejection", ({ reason }) => reason?.name !== "AbortError" && this.notify(`Не получилось: ${reason?.message ?? "неизвестная ошибка"}`));
    $("fileInput").addEventListener("change", ({ target }) => {
      this.files.importFile(target.files[0]);
      target.value = "";
    });
    const resize = new ResizeObserver(() => {
      this.plan.resize();
      this.sceneHost.resize();
    });
    // Холст 3D может быть заменён при переходе на запасной рендер, поэтому наблюдаем за его рамкой.
    resize.observe($("planCanvas"));
    resize.observe($("sceneCanvas").parentElement);
    document.addEventListener("visibilitychange", () => this.#offerForeignChange());
    // Браузер сам показывает вопрос; спрашивать, когда терять нечего, нельзя — к таким вопросам быстро привыкают.
    addEventListener("beforeunload", (event) => {
      const drafts = [this.dialog, this.bench, this.picker].some((dialog) => dialog.isDirty);
      if (drafts || this.autosave.isUnsaved || this.progress.busy || this.collaboration.isSending) event.preventDefault();
    });
    addEventListener("focus", () => this.#offerForeignChange());
    // Подписи на холсте рисуются системным шрифтом, пока не загрузится Inter.
    document.fonts?.ready.then(() => this.plan.requestDraw());
    document.querySelector('[data-command="restoreLegacy"]').hidden = !this.storage.legacy();
  }

  // --- обновление экрана --------------------------------------------------

  #onStoreChange(reason) {
    this.plan.requestDraw();
    this.sceneHost.update();
    if (reason === "preview") return;
    this.inspector.update();
    this.finance.update();
    if (reason === "commit") this.#syncPage();
  }

  #syncPage() {
    const { data, history } = this.store;
    this.library.update();
    this.repair.panel.update();
    this.#showStart();
    for (const button of document.querySelectorAll("[data-reference]")) button.hidden = !hasReference(data);
    const title = data.meta?.title || "Без названия";
    $("projectTitle").textContent = title;
    $("projectAddress").textContent = data.meta?.address ?? "";
    for (const button of document.querySelectorAll('[data-command="undo"]')) button.disabled = !history.canUndo;
    for (const button of document.querySelectorAll('[data-command="redo"]')) button.disabled = !history.canRedo;
    document.querySelector('[data-command="toggleReference"]').setAttribute("aria-pressed", data.settings.reference);
    document.querySelector('[data-command="toggleCutaway"]').setAttribute("aria-pressed", data.settings.cutaway);
    this.underlay.load();
  }

  /** Пустой план подсказывает первый шаг, пока человек не взял инструмент. */
  #showStart() {
    $("planStart").hidden = this.tool !== "select" || !isBlank(this.store.data);
  }
  #showSaveStatus(status) {
    $("saveStatus").textContent = SAVE_STATUS[status];
    $("saveStatus").dataset.status = status;
    document.querySelector('[data-command="downloadRecovery"]').hidden = !this.storage.recovery();
    if (status === "damaged") this.notify("Сохранение повреждено. Его копию можно скачать на вкладке «Проект».");
  }

  #showPlanView({ scale, pointer }) {
    if (pointer !== undefined) this.collaboration?.presence.point(pointer);
    else this.collaboration?.presence.pulse();
    if (scale) $("planScale").textContent = `1 м = ${Math.round(scale)} px`;
    if (pointer !== undefined) $("planPointer").textContent = pointer ? `X ${fmt(pointer.x)} · Y ${fmt(pointer.y)}` : "";
  }
  #applyTheme(dark) {
    this.palette = dark ? DARK : LIGHT;
    this.plan.setPalette(this.palette);
    this.sceneHost.setDark(dark);
  }

  /** @param action {{label, run, over}} необязательная кнопка в сообщении; over — действию не мешают открытые окна */
  notify(text, action) {
    this.toast.show(text, action && { ...action, run: () => (action.over ? action.run() : this.closeDialogs(action.run)) });
  }
  /** Закрывает открытые окна сверху вниз и спрашивает о несохранённом. @param then что сделать, когда закроются все */
  closeDialogs(then) {
    const top = [this.news, this.picker, this.bench, this.dialog].find((dialog) => dialog.isOpen);
    if (top) top.leave(() => this.closeDialogs(then));
    else then();
  }
  async copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      this.notify("Скопировано");
    } catch {
      throw Error("Браузер не разрешил копирование. Выделите текст и скопируйте вручную");
    }
  }
  savePreference(key, value) {
    this.preferences = { ...this.preferences, [key]: value };
    this.storage.writeJson(STORAGE_KEYS.preferences, this.preferences);
  }

  #offerForeignChange() {
    if (document.hidden || !this.autosave.foreignChange || this.dialog.isOpen || this.picker.isOpen) return;
    this.autosave.foreignChange = false;
    this.files.loadForeignChange();
  }

  // --- режимы -------------------------------------------------------------

  setTool(tool) {
    this.tool = tool;
    this.plan.setTool(tool);
    if (["scene", "budget"].includes(this.view) && tool !== "select" && !(this.view === "scene" && this.repair.tapping)) this.showPlan();
    const shown = tool === "polygon" ? "room" : tool;
    for (const button of document.querySelectorAll(".tool")) button.setAttribute("aria-pressed", button.dataset.tool === shown);
    const { hint } = TOOLS[tool] ?? STRUCTURES[tool] ?? HIDDEN_TOOLS[tool];
    $("toolHint").textContent = hint;
    $("toolHint").hidden = !hint;
    this.#showStart();
    this.toolMenu.show(tool);
    this.#showToolOptions();
    this.repair.sync();
  }
  #showToolOptions() {
    this.toolOptions.show(this.tool, { variant: this.plan.variant, multi: this.plan.multi, touch: TOUCH.matches });
  }
  setView(view) {
    this.view = view;
    $("stage").dataset.layout = view;
    for (const button of document.querySelectorAll(".segment [data-view]")) button.setAttribute("aria-pressed", button.dataset.view === view);
    if (view === "split" || view === "scene") this.sceneHost.load();
    // Без 3D на экране сборка стоит, и ждать её под экраном загрузки незачем. При запуске, пока нет меню, решает #showLoading.
    else if (this.menu) this.loader.finish();
    this.inspector.costFirst = view === "budget";
    this.inspector.update();
    this.finance.update();
  }
  /** Вид, в котором есть план: на телефоне — только он. */
  showPlan() {
    this.setView(COMPACT.matches ? "plan" : "split");
  }
  fitViews() {
    this.plan.fit(true);
    this.scene?.fit();
  }
  setSetting(key, value) {
    this.edits.commit((project) => void (project.settings[key] = value));
  }

  // --- выделение ----------------------------------------------------------

  /** quiet — выделение началом перетаскивания: панель не должна закрыть предмет под пальцем. */
  select(selection, { quiet = false, exact = false } = {}) {
    this.store.select(selection, { exact });
    const { selected } = this.store;
    const { title, description } = describeSelection(this.store.selection, selected);
    $("liveRegion").textContent = selected ? (selection.kind === "group" ? `Выбрано предметов: ${selected.items.length}` : `Выбрано: ${title}. ${description}`) : "Выделение снято";
    if (!selected || quiet) return;
    this.panels.open("inspector");
    this.plan.reveal(this.panels.coveredBy(this.plan.canvas));
  }
  /** Номера выделенных предметов. */
  get #selectedIds() {
    const { selection } = this.store;
    return selection?.kind === "group" ? selection.ids : selection?.kind === "object" ? [selection.id] : [];
  }
  selectMany(ids, { add = false } = {}) {
    const all = [...new Set([...(add ? this.#selectedIds : []), ...ids])];
    this.select(all.length > 1 ? { kind: "group", ids: all } : all.length ? { kind: "object", id: all[0] } : null, { quiet: true });
  }
  toggleSelected(id) {
    const ids = this.#selectedIds;
    this.selectMany(ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]);
  }
  escape() {
    if (this.plan.cancelDraft()) return;
    if (this.scene?.walk.tour) {
      this.scene.walk.stopTour();
      return;
    }
    if (this.scene?.walking && ["split", "scene"].includes(this.view)) {
      this.scene.show("corner");
      return;
    }
    if (this.panels.closeAll()) return;
    if (this.tool !== "select") this.setTool("select");
    else if (this.store.selection) this.select(null);
  }

  undo() {
    if (this.store.undo()) this.notify("Действие отменено");
  }
  redo() {
    if (this.store.redo()) this.notify("Действие повторено");
  }
}
