/** Мастерская окон и балконов: блок из секций, вид из комнаты и с улицы, фурнитура, цвета и живая модель. */
import { html } from "../../core/html.js";
import { millimetres, round } from "../../core/utils.js";
import { WINDOW_FIT } from "../../data/fit-options.js";
import { setFit, usualValue } from "../../services/fit.js";
import { arrange, BLOCK_SASHES, blockWarnings, MAX_SECTIONS, SECTION_LIMITS, sectionsOf, sectionsValid } from "../../services/sections.js";
import { openingMats, openingSlots } from "../../services/slots.js";
import { buildBlock } from "../render/models/window-block.js";
import { fitSection, materialRow } from "../inspector/fields.js";
import { GlazingCanvas } from "./glazing-canvas.js";
import { PreviewPane, previewPane } from "./preview-pane.js";
import { Steps, actButton, flagField, mmField, noticeList, pickField, readSetting, stepButtons, tabsRow } from "./workshop-parts.js";

const TABS = [["scheme", "Схема"], ["section", "Секция"], ["frame", "Рама"], ["colors", "Цвета"]];
const SIDES = [["in", "Из комнаты"], ["out", "С улицы"]];
const KINDS = [["window", "Окно"], ["door", "Дверь"]];
const FILLS = [["panel", "Глухая панель"], ["glass", "Стекло с поперечиной"]];
/** Поворот модели, при котором она видна с нужной стороны. */
const LOOK = { in: 24, out: 204 };
const FRAME_GROUPS = WINDOW_FIT.map(([name, list]) => [name, list.filter(([key]) => key !== "n" && !key.startsWith("sash"))]);

/**
 * @param o {{dialog, title, value: {sections, width, height, fit, mats}, inside, thickness, templates, minHeight, maxHeight, maxWidth, fixed, wall, pickMaterial(row, done), onSave(value), onReset}}
 *   fixed — размеры задаёт стена балкона, wall — материал отделки
 */
export const openGlazing = (o) => new GlazingWorkshop(o).open();

class GlazingWorkshop {
  constructor(o) {
    Object.assign(this, o, { tab: "scheme", chosen: 0, side: "in" });
    this.steps = new Steps({ ...structuredClone(o.value), sections: arrange(o.value.sections, o.value.width) });
    this.state = this.steps.value;
  }
  get opening() {
    return { kind: "window", style: "block", sill: 0, ...this.state };
  }
  open() {
    this.dialog.open({
      title: this.title, body: this.#body(), action: "Сохранить блок", studio: true, isDirty: () => this.dirty,
      onReady: () => {
        const { element } = this.dialog;
        this.canvas = new GlazingCanvas(element.querySelector("#glazingSvg"), {
          state: () => this.state, selected: () => this.chosen, outside: () => this.side === "out",
          mirrored: () => (this.inside > 0) === (this.side === "out"), toward: () => Boolean(this.state.fit?.outward) === (this.side === "out"),
          select: (index) => this.#select(index),
          change: (sections, final) => (final ? this.#commit({ ...this.state, sections }) : this.#draft({ ...this.state, sections })),
        });
        this.pane = new PreviewPane(element);
        this.#look();
      },
      onClose: () => {
        this.canvas?.close();
        this.pane?.close();
      },
      onAct: (data) => this.#act(data),
      onChange: (input) => this.#change(input),
      onConfirm: () => this.onSave(this.state),
    });
    // Настройки рамы и строки материалов пришли из панели свойств: у них свои метки действий.
    this.dialog.element.querySelector(".studio__side").addEventListener("click", (event) => {
      const row = event.target.closest("[data-action]")?.dataset;
      if (row?.action === "fitReset") this.#commit({ ...this.state, fit: undefined });
      else if (row?.action === "material") this.#material(row.slot);
    });
  }
  #draft(state) {
    this.state = state;
    this.canvas.draw();
    this.#model();
  }
  #commit(state, chosen = this.chosen) {
    if (!sectionsValid(state.sections)) {
      this.#show(this.steps.value, this.chosen);
      throw Error("Такие размеры секций не подходят");
    }
    this.steps.push(state);
    this.dirty = true;
    this.#show(state, chosen);
  }
  #show(state, chosen) {
    this.state = state;
    this.chosen = Math.min(chosen, state.sections.length - 1);
    this.dialog.update(this.#body());
    this.canvas.draw();
    this.#model();
  }
  #model() {
    const o = this.opening;
    const mats = { reveal: this.wall, ...openingMats(o) };
    const back = this.#yaw > 90 && this.#yaw < 270;
    this.pane?.show({ back, build: () => buildBlock(o, this.thickness, this.inside, true), mats });
  }
  get #yaw() {
    return (LOOK[this.side] + (this.inside > 0 ? 0 : 180)) % 360;
  }
  #look() {
    this.pane.turnTo(this.#yaw);
    this.#model();
  }
  #select(index) {
    this.tab = "section";
    this.#refresh(index);
  }
  #refresh(chosen = this.chosen) {
    this.chosen = chosen;
    this.dialog.update(this.#body());
    this.canvas.draw();
  }
  #material(slot) {
    const row = openingSlots(this.opening).find((r) => r.slot === slot);
    this.pickMaterial(row, ({ id, color }) => this.#commit({ ...this.state, mats: { ...this.state.mats, [slot]: color ? { id, color } : id } }));
  }

  #act({ act, value }) {
    const { sections, width } = this.state;
    const [i, n] = [this.chosen, sections.length];
    if (act === "tab") {
      this.tab = value;
      this.#refresh();
    } else if (act === "side") {
      this.side = value;
      this.#refresh();
      this.#look();
    } else if (act === "undo" || act === "redo") this.#show(this.steps.move(act === "undo" ? -1 : 1), i);
    else if (act === "doors") {
      const open = this.pane.toggleDoors();
      const button = this.dialog.element.querySelector("[data-act=doors]");
      button.setAttribute("aria-pressed", String(open));
      button.querySelector("span").textContent = open ? "Закрыть створки" : "Открыть створки";
    } else if (act === "scheme") {
      const made = this.templates.find(([key]) => key === value)[2](Math.max(2, Math.round(width / 0.75)));
      // Схема описана так, как её видно из комнаты.
      this.#commit({ ...this.state, sections: arrange(this.inside > 0 ? made : made.toReversed(), width) }, 0);
    } else if (act === "add") {
      if (n >= MAX_SECTIONS) throw Error(`Не больше ${MAX_SECTIONS} секций`);
      // «Справа» — на рисунке: порядок вдоль стены зависит от того, с какой стороны смотрят.
      const after = (value === "right") !== ((this.inside > 0) === (this.side === "out"));
      const at = i + Number(after);
      const half = round(sectionsOf(this.state)[i].w / 2, 4);
      const { door, ...rest } = sections[i];
      const twin = { ...rest, w: half, open: "fix", ...(door && { foot: 0 }) };
      if (half < SECTION_LIMITS.w[0]) throw Error("Секция слишком узкая, чтобы делить её пополам");
      this.#commit({ ...this.state, sections: sections.map((s, q) => (q === i ? { ...s, w: half } : s)).toSpliced(at, 0, twin) }, at);
    } else if (act === "drop") {
      if (n === 1) throw Error("В блоке должна остаться хотя бы одна секция");
      const near = i ? i - 1 : 1;
      const wide = sections.map((s, q) => (q === near ? { ...s, w: Math.min(SECTION_LIMITS.w[1], s.w + sections[i].w) } : s)).toSpliced(i, 1);
      this.#commit({ ...this.state, sections: arrange(wide, width) }, Math.max(0, i - 1));
    } else if (act === "even") this.#commit({ ...this.state, sections: sections.map((s) => ({ ...s, w: round(width / n, 4) })) });
    else if (act === "mirror") {
      const other = (open = "fix") => (open.endsWith("left") ? open.replace("left", "right") : open.replace("right", "left"));
      this.#commit({ ...this.state, sections: sections.toReversed().map((s) => ({ ...s, open: other(s.open) })) }, n - 1 - i);
    } else if (act === "reset") {
      this.onReset();
      this.dialog.close();
    }
  }
  #change(input) {
    const { set, control } = input.dataset;
    if (control) {
      const key = control.slice(4);
      const item = { fit: this.state.fit };
      setFit("window", item, "fit", key, input.type === "checkbox" ? input.checked : input.value);
      this.#commit({ ...this.state, fit: item.fit });
      return;
    }
    if (!set) return;
    const [key, value] = readSetting(input);
    if (key === "width" || key === "height") {
      if (value === null) throw Error("Введите размер");
      this.#commit({ ...this.state, [key]: value, ...(key === "width" && { sections: arrange(this.state.sections, value) }) });
      return;
    }
    const { sections, width } = this.state;
    const i = this.chosen;
    if (key === "w") {
      this.#commit({ ...this.state, sections: this.#widened(i, value) });
      return;
    }
    const patch = key === "kind" ? (value === "door" ? { door: true, foot: 0, low: 0.75, open: "tiltleft" } : { door: undefined, foot: 0.85, low: 0 }) : { [key]: value ?? 0 };
    const next = { ...sections[i], ...patch };
    if (!next.door) delete next.door;
    this.#commit({ ...this.state, sections: arrange(sections.with(i, next), width) });
  }
  /** Секция получает точную ширину, остальные делят оставшееся место. */
  #widened(index, w) {
    const { width } = this.state;
    const list = sectionsOf(this.state).map((s, i) => ({ ...this.state.sections[i], w: s.w }));
    const rest = width - list[index].w;
    if (list.length === 1) throw Error("Одна секция всегда занимает весь проём");
    if (w === null || w > width - SECTION_LIMITS.w[0] * (list.length - 1)) throw Error("Остальным секциям не хватит места");
    return list.map((s, i) => ({ ...s, w: round(i === index ? w : (s.w * (width - w)) / rest, 4) }));
  }

  #body() {
    const { sections } = this.state;
    const section = sections.length > 1 ? `Секция ${this.chosen + 1} из ${sections.length}` : "Одна секция";
    return html`<div class="studio studio--shop">
      <div class="studio__main">
        <div class="studio__bar">${stepButtons(this.steps)}${tabsRow("side", SIDES, this.side, "С какой стороны смотреть")}</div>
        <svg id="glazingSvg" class="shop-canvas" data-live tabindex="0" role="group" aria-label="Схема блока. Стрелки выбирают секцию"></svg>
        ${previewPane("Модель блока", { doors: "Открыть створки" })}
      </div>
      <div class="studio__side">
        ${tabsRow("tab", TABS, this.tab, "Раздел настройки")}
        ${{ scheme: () => this.#scheme(), section: () => this.#section(section), frame: () => this.#frame(), colors: () => this.#colors() }[this.tab]()}
        ${noticeList(blockWarnings(this.opening))}
      </div></div>`;
  }
  #scheme() {
    const { width, height } = this.state;
    return html`<section><h3 class="label">Размер блока</h3>
        ${this.fixed ? html`<p class="hint">Ширину ${millimetres(width)} мм и высоту ${millimetres(height)} мм задают стена балкона и потолок.</p>`
          : html`<div class="field-pair">${mmField("width", "Ширина", width, { min: 350, max: Math.floor(this.maxWidth * 1000) })}${mmField("height", "Высота", height, { min: 500,
            max: Math.floor(this.maxHeight * 1000) })}</div>`}</section>
      <section><h3 class="label">Готовые схемы</h3><div class="stack">${this.templates.map(([key, name]) => actButton("scheme", "", name, { value: key }))}</div></section>
      <section><h3 class="label">Все секции</h3><div class="stack">${actButton("even", "spread-x", "Сделать одинаковыми")}${actButton("mirror", "mirror", "Отразить слева направо")}</div>
      <p class="hint">Стойки между секциями и низ окна можно двигать прямо на схеме.</p></section>
      ${this.onReset && actButton("reset", "undo", "Вернуть остекление из настроек балкона", {}, "btn--ghost")}`;
  }
  #section(title) {
    const s = sectionsOf(this.state)[this.chosen];
    const own = this.state.sections[this.chosen];
    return html`<section><h3 class="label">${title}</h3>
        <div class="field-pair">${pickField("kind", "Что это", KINDS, s.door ? "door" : "window")}${mmField("w", "Ширина", s.w, { min: SECTION_LIMITS.w[0] * 1000, max: SECTION_LIMITS.w[1] * 1000 })}</div>
        ${pickField("open", "Открывание, вид из комнаты", BLOCK_SASHES, s.open)}
        ${!s.door && mmField("foot", "Низ окна над полом", s.foot, { max: SECTION_LIMITS.foot[1] * 1000 })}
        <div class="field-pair">${mmField("low", "Нижняя часть", own.low ?? 0, { max: SECTION_LIMITS.low[1] * 1000 })}${mmField("top", "Фрамуга сверху", own.top ?? 0, { max: SECTION_LIMITS.top[1] * 1000 })}</div>
        ${s.low > 0 && pickField("fill", "Чем закрыт низ", FILLS, s.fill)}
        ${s.top > 0.12 && flagField("vent", "Фрамуга откидывается", s.vent)}
        <p class="hint">Ноль в поле «Нижняя часть» — стекло на всю створку.</p></section>
      <section><div class="stack">${actButton("add", "plus", "Добавить секцию слева", { value: "left" })}${actButton("add", "plus", "Добавить секцию справа", { value: "right" })}
        ${actButton("drop", "trash", "Убрать секцию", { disabled: this.state.sections.length === 1 }, "btn--danger-quiet")}</div></section>`;
  }
  #frame() {
    return fitSection("Профиль, стекло, откосы, ручки", FRAME_GROUPS, this.state.fit, usualValue);
  }
  #colors() {
    return html`<section><h3 class="label">Материалы и цвет</h3><ul class="list">${openingSlots(this.opening).map((row) => materialRow(row.label, "slot", row, row.slot))}</ul>
      <p class="hint">Рама бывает разной с двух сторон: например, белая в комнате и под дерево снаружи. Стекло выбирается во вкладке «Рама».</p></section>`;
  }
}
/** Блок по обычному окну: створки становятся секциями, размеры остаются прежними. @param inside с какой стороны комната */
export function blockFrom(o, sashes, inside) {
  const list = sashes.map((open) => ({ w: round(o.width / sashes.length, 4), open, foot: round(o.sill, 3) }));
  const fit = Object.fromEntries(Object.entries(o.fit ?? {}).filter(([key]) => key !== "n" && !key.startsWith("sash")));
  return { sections: inside > 0 ? list : list.toReversed(), width: o.width, height: round(o.sill + o.height, 4), ...(Object.keys(fit).length && { fit }), ...(o.mats && { mats: o.mats }) };
}
