/** Кнопки меню и панели свойств: что открыть и что сделать. */
import { STORAGE_KEYS } from "../core/constants.js";
import { $ } from "../core/dom.js";
import { uid } from "../core/utils.js";
import { boundaryDialog, calibrationDialog, measurementDialog, openingDialog, roomDialog } from "../components/dialogs/form-dialogs.js";
import { helpDialog, referenceDialog } from "../components/dialogs/info-dialogs.js";
import { networkDialog } from "../components/dialogs/network-dialog.js";
import { diagnosticsDialog, estimateDialog, renovationDialog, scheduleDialog } from "../components/dialogs/report-dialogs.js";
import { sizeDialog } from "../components/dialogs/size-dialog.js";
import { surveyDialog } from "../components/dialogs/survey-dialog.js";
import { customItemDialog, onboardingDialog, printDialog } from "../components/dialogs/tool-dialogs.js";
import { hasReference } from "../data/reference-image.js";
import { diagnose } from "../services/diagnostics.js";
import { isBlank } from "../services/editing.js";
import { checkComfort, passageWidth } from "../services/ergonomics.js";
import { Workshops } from "./workshops.js";

export class Commands {
  constructor(studio) {
    this.studio = studio;
    this.workshops = new Workshops(studio);
    const { files, projects, edits, dialog } = studio;
    const setting = (key) => () => studio.setSetting(key, !this.data.settings[key]);
    this.actions = {
      undo: () => studio.undo(),
      redo: () => studio.redo(),
      import: () => $("fileInput").click(),
      exportJson: () => files.exportJson(),
      exportCsv: () => files.exportCsv(),
      exportSvg: () => this.#withRooms(() => dialog.open(printDialog(this.data, (options) => files.exportSvg(options), true))),
      exportDxf: () => files.exportDxf(),
      exportPlan: () => files.exportImage("plan"),
      exportScene: () => files.exportImage("scene"),
      pdf: () => this.#withRooms(() => dialog.open(printDialog(this.data, (options) => files.exportPdf(options)))),
      restoreReference: () => files.restoreReference(),
      restoreLegacy: () => files.restoreLegacy(),
      downloadRecovery: () => files.downloadRecovery(),
      reset: () => files.reset(),
      projects: () => projects.open(),
      newProject: () => projects.create(),
      versions: () => projects.openVersions(),
      share: () => projects.share(),
      sync: () => studio.collaboration.open(),
      underlay: () => studio.underlay.open(),
      reference: () => dialog.open(referenceDialog()),
      updates: () => studio.updates.open(),
      help: () => dialog.open(helpDialog()),
      onboarding: () => this.#welcome(),
      toggleReference: () => this.#reference(),
      toggleCutaway: setting("cutaway"),
      planZoomIn: () => studio.plan.zoom(1.25),
      planZoomOut: () => studio.plan.zoom(1 / 1.25),
      planFit: () => studio.plan.fit(true),
      sceneZoomIn: () => studio.scene?.zoom(1 / 1.2),
      sceneZoomOut: () => studio.scene?.zoom(1.2),
      sceneFit: () => studio.scene?.fit(),
      select: ({ kind, id, exact }) => studio.select({ kind, id }, { exact: Boolean(exact) }),
      // Ответ записывается, когда поле теряет фокус, то есть уже при нажатии на эту кнопку.
      commentReply: () => $("field-reply")?.focus(),
      clearSelection: () => studio.select(null),
      color: ({ color }) => edits.changeField("color", color),
      remove: () => edits.removeSelection(),
      curtainsOpen: () => edits.changeControl("cover", 0),
      curtainsClose: () => edits.changeControl("cover", 100),
      duplicate: () => edits.duplicate(),
      rotate: () => edits.rotate(1, true),
      align: ({ value }) => edits.align(value),
      distribute: ({ value }) => edits.distribute(value),
      diagnose: () => this.#diagnose(),
      estimate: () => this.#withRooms(() => dialog.open(estimateDialog(this.data, { csv: (result) => files.exportEstimate(result), setNorms: (norms) => studio.finance.setNorms(norms) }))),
      budget: () => studio.finance.open(),
      costSelection: () => studio.finance.openSelection(),
      costLine: ({ key }) => studio.finance.openLine(key),
      exportBudget: () => studio.finance.exportCsv(),
      tour: () => studio.sceneHost.tour(),
      renovation: () => this.#renovation(),
      openingSchedule: () => dialog.open(scheduleDialog(this.data.openings)),
      networks: () => this.#networks(),
      mountList: () => this.#networks("mounts"),
      pointSchedule: () => this.#networks("points"),
      survey: () => this.#survey(),
      ar: () => studio.ar.open(),
      material: (options) => this.workshops.material(options),
      cabinet: () => this.workshops.editCabinet(),
      kitchen: () => this.workshops.editKitchen(),
      worktop: () => this.workshops.editWorktop(),
      ceiling: () => this.workshops.editCeiling(),
      pickRoom: () => this.#withRoom(() => undefined),
      ceilingRoom: () => this.#withRoom(() => this.workshops.editCeiling()),
      finishRoom: ({ target, query }) => this.#withRoom(() => this.workshops.material({ target, query })),
      glazing: ({ value } = {}) => {
        if (value) studio.select({ kind: "wall", id: value });
        this.workshops.editGlazing();
      },
      addRoom: () => dialog.open(roomDialog(this.data, this.#apply)),
      addOnWall: ({ value }) => edits.addOnWall(value),
      joinOnWall: () => edits.joinOnWall(),
      addOpening: () => this.#withRooms(() => dialog.open(openingDialog(this.data, this.#apply))),
      addMeasurement: () => dialog.open(measurementDialog(this.#apply)),
      size: () => this.#withRooms(() => {
        const { selection, selected } = studio.store;
        const kind = ["annotation", "point"].includes(selection?.kind) ? null : selection;
        dialog.open(sizeDialog({ data: this.data, selection: kind, item: kind && selected, apply: this.#apply }));
      }),
      scaleTool: () => studio.setTool(studio.tool === "scale" ? "select" : "scale"),
      calibrate: () => this.#withRooms(() => dialog.open(calibrationDialog(this.data, this.#apply))),
      boundary: () => {
        const { selection } = studio.store;
        this.#withRooms(() => dialog.open(boundaryDialog(this.data, (change) => this.#apply(change, selection))));
      },
    };
  }
  get data() {
    return this.studio.store.data;
  }
  run(name, options = {}) {
    if (this.actions[name]) this.actions[name](options);
    else this.studio.edits.run(name, options);
  }

  /** Переход из поиска: инструмент плана или команда. */
  follow({ tool, command, ...options }) {
    const { studio } = this;
    if (!studio.panels.isDocked("library")) studio.panels.close("library");
    if (tool) studio.setTool(tool);
    else this.run(command, options);
  }
  /** Действие над помещением: берёт выбранное, иначе самое большое. */
  #withRoom(action) {
    this.#withRooms(() => {
      const { studio, data } = this;
      if (studio.store.selection?.kind !== "room") {
        const size = (room) => room.w * room.h;
        studio.select({ kind: "room", id: data.rooms.reduce((best, room) => (size(room) > size(best) ? room : best)).id });
      }
      action();
    });
  }
  #withRooms(action) {
    if (this.data.rooms.length) action();
    else this.studio.notify("Сначала создайте помещение");
  }
  /** Правка из окна. @returns {string | undefined} текст ошибки для формы */
  #apply = (change, selection = null) => {
    const { studio } = this;
    const { error, changed } = studio.store.commit(change);
    if (error) return error;
    if (changed) {
      studio.select(selection);
      studio.fitViews();
    }
    return undefined;
  };

  #networks(tab) {
    const { studio } = this;
    const { dialog, edits, files } = studio;
    dialog.open(networkDialog({
      data: () => this.data,
      setWiring: (patch) => edits.setWiring(patch),
      setLine: (key, patch) => edits.setLine(key, patch),
      setLayer: (key, on) => studio.setSetting(key, on),
      addPoints: (list) => edits.addPoints(list),
      show: (selection) => {
        dialog.close();
        studio.select(selection);
      },
      csv: () => files.exportNetworks(),
      refresh: (body) => dialog.update(body),
    }, tab));
  }
  #survey() {
    const { selection, selected } = this.studio.store;
    const room = selection?.kind === "room" ? selected : null;
    this.studio.dialog.open(surveyDialog(room, this.data, this.#apply, (body) => this.studio.dialog.update(body)));
  }
  #diagnose() {
    const { studio, data } = this;
    studio.dialog.open(diagnosticsDialog(diagnose(data), checkComfort(data), passageWidth(data), (id, kind) => {
      studio.dialog.close();
      studio.select({ kind: studio.store.data.openings.some((o) => o.id === id) ? "opening" : kind, id });
    }));
  }
  #renovation() {
    this.studio.dialog.open(renovationDialog(this.data, {
      setPhase: (phase) => {
        this.studio.setSetting("phase", phase);
        this.studio.dialog.close();
      },
    }));
  }
  #welcome() {
    const { studio } = this;
    const { dialog, projects } = studio;
    const file = () => {
      dialog.close();
      $("fileInput").click();
    };
    const actions = { create: () => projects.create(), demo: () => projects.demo(), own: () => dialog.close(), file };
    dialog.open({ ...onboardingDialog(isBlank(this.data), actions), onClose: () => studio.savePreference("welcomed", true) });
  }
  /** Подложка включается, если она есть; если нет — предлагается загрузить свою. */
  #reference() {
    const { data, studio } = this;
    if (data.underlay || hasReference(data)) studio.setSetting("reference", !data.settings.reference);
    else studio.underlay.open();
  }

  editCustomItem(item) {
    const { studio } = this;
    const store = (items) => {
      if (!studio.storage.writeJson(STORAGE_KEYS.customItems, items)) return "Браузер не дал сохранить предмет";
      studio.library.renderCatalog();
      return undefined;
    };
    const items = studio.projects.customItems();
    studio.dialog.open(customItemDialog(item, {
      save: (fields) => {
        // Конструкция из мастерской и материалы сохраняются: форма меняет только название и габариты.
        if (!studio.projects.saveCustomItem({ type: "custom", ...item, ...fields, id: item?.id ?? uid() })) return "Браузер не дал сохранить предмет";
        studio.library.renderCatalog();
        return undefined;
      },
      remove: (id) => {
        store(items.filter((i) => i.id !== id));
        studio.dialog.close();
      },
    }));
  }
}
