/** Вкладка «Ремонт»: связывает инструменты стройки с планом, 3D и сметой. */
import { RepairPanel } from "../components/library/repair-panel.js";
import { BRUSHES, STYLES } from "../data/repair-options.js";
import { itemOf } from "../services/editing.js";
import { applyStyle, brushUsual, demolish, paint } from "../services/repair.js";
import { toggleStage } from "../services/stages.js";

/** Инструменты, которые действуют нажатием на то, что уже стоит. */
const TAPPING = new Set(["demolish", "paint"]);

export class Repair {
  constructor(studio) {
    this.studio = studio;
    this.brushes = { ...brushUsual(), ...studio.preferences.brushes };
    this.panel = new RepairPanel(studio.store, {
      setTool: (tool) => this.pickTool(tool),
      setVariant: (tool, value) => this.variant(tool, value),
      pickBrush: (id) => this.pickBrush(id),
      catalog: (sub) => studio.library.openStructures(sub),
      style: (id) => this.style(STYLES.find((s) => s.id === id)),
      stage: (id) => studio.edits.commit((project) => void toggleStage(project, id)),
      setPhase: (value) => studio.setSetting("phase", value),
      report: () => studio.commands.run("renovation"),
      budget: () => studio.finance.open(),
      cost: () => studio.finance.cost,
    });
    this.sync();
  }
  get tapping() {
    return TAPPING.has(this.studio.tool);
  }
  /** Пока открыта вкладка, стены и проёмы ставятся как новые: они входят в работы и смету. */
  get building() {
    return !this.panel.element.hidden;
  }
  sync() {
    const { variant } = this.studio.plan;
    this.panel.show({ tool: this.studio.tool, brush: variant.paint, partition: variant.wall || "drywall", brushes: this.brushes });
  }
  pickTool(tool) {
    const { studio } = this;
    if (tool === "wall" && !studio.plan.variant.wall) studio.plan.variant.wall = "drywall";
    const next = studio.tool === tool ? "select" : tool;
    // Иначе работа не видна: снесённое скрыто в «Стало», новое — в «Было».
    if (next !== "select" && next !== "paint" && studio.store.data.settings.phase !== "plan" && studio.store.data.settings.phase) studio.setSetting("phase", "plan");
    studio.setTool(next);
    if (next !== "select" && !studio.panels.isDocked("library")) studio.panels.close("library");
  }
  variant(tool, value) {
    this.studio.plan.variant[tool] = value;
    this.studio.setTool(this.studio.tool);
  }
  /** Нажатие инструментом. at — точка, со стороны которой смотрят на стену. */
  use(hit, at) {
    const { studio } = this;
    if (studio.tool === "demolish") {
      let text = "";
      studio.edits.commit((project) => void (text = demolish(project, hit)));
      studio.notify(text || "Сносятся стены, проёмы и конструкции");
      return;
    }
    const brush = studio.plan.variant.paint;
    let done = false;
    studio.edits.commit((project) => void (done = paint(project, hit, at, brush, this.brushes[brush])));
    if (!done) studio.notify(brush === "wall" ? "Нажмите на стену" : "Нажмите на помещение или его стену");
  }
  pickBrush(id) {
    const [, name, purpose] = BRUSHES.find(([key]) => key === id);
    this.studio.commands.workshops.brush({
      title: `Кисть: ${name.toLowerCase()}`, purpose, value: this.brushes[id], laid: id !== "ceiling", lay: this.brushes[id].lay,
      onApply: (choice) => {
        this.brushes[id] = { id: choice.id, color: choice.color, ...(choice.lay && { lay: choice.lay }) };
        this.studio.savePreference("brushes", this.brushes);
        this.sync();
      },
    });
  }
  style(style) {
    const { studio } = this;
    const { selection } = studio.store;
    const done = studio.edits.commit((project) => void applyStyle(project, style, selection?.kind === "room" ? itemOf(project, selection) : null));
    studio.notify(done ? `Отделка «${style.name}» применена` : "Такая отделка уже применена", done ? { label: "Вернуть", run: () => studio.undo() } : undefined);
  }
}
